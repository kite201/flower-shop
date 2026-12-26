import { createServer } from 'node:http';
import pg from 'pg';
import express from 'express';
import session from 'express-session';
import multer from 'multer';
import bcrypt from 'bcrypt';
const upload = multer({dest: 'uploads/'});


const hostname = '127.0.0.1';
const port = 3000;

const app = express();

app.use('/discover', express.static('discover-page'));

app.use('/src', express.static('src'));

app.use('/login', express.static('login-page'));

app.use('/register', express.static('register-page'));

app.use('/product', express.static('product-page'));

app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 }
}))

app.use(express.static('home-page'));
app.use('/basket', express.static('basket-page'))
app.use(express.json());

app.use('/owner-shop', requireRole('admin'), express.static('test'));

app.use('/owner', requireRole('admin'), express.static('orders'));

function requireRole(...roles) {
  return (req, res, next) => {
    const user = req.session.userId;
    if (!user) return res.status(401).json({ error: "Not logged in" });
    if (!roles.includes(req.session.role)) return res.status(403).json({ error: "Forbidden" });
    next();
  };
}

function requireLoggedIn(req, res, next){
    const user = req.session.userId;
    if (!user) return res.status(401).json({ error: "Not logged in" });
    next();
}

const dbConfig = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
};

const shopUserPool = new pg.Pool({
    ...dbConfig,
    user: process.env.SHOP_DB_USER,
    password: process.env.SHOP_DB_PASSWORD,
});

const serverOwnerPool = new pg.Pool({
    ...dbConfig,
    user: process.env.OWNER_DB_USER,
    password: process.env.OWNER_DB_PASSWORD,
});

app.get('/api/get-images/:id', async (req, res) => {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId)) {
        return res.status(400).json({ message: 'Bad id' });
    }

    try {
        const { rows } = await serverOwnerPool.query(
            'SELECT path FROM product_images WHERE product_id = $1 ORDER BY position',
            [productId]
        );
        res.status(200).json(rows);   // [{ path: '/uploads/abc.jpg' }, ...]
    } catch (error) {
        console.log('Error:', error);
        res.status(500).json({ message: 'Server error!' });
    }
});

app.get('/api/get-cover-photo/:id', async (req, res) => {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId)) {
        return res.status(400).json({ message: 'Bad id' });
    }

    try {
        const { rows } = await serverOwnerPool.query(
            'SELECT path FROM product_images WHERE product_id = $1 ORDER BY position LIMIT 1',
            [productId]
        );

        const cover = rows[0]?.path ?? null;
        res.status(200).json({cover});   // [{ path: '/uploads/abc.jpg' }, ...]
    } catch (error) {
        console.log('Error:', error);
        res.status(500).json({ message: 'Server error!' });
    }
});

app.get('/api/product/:id', async (req, res) => {
    const id = Number(req.params.id);
    try{
        const result = await serverOwnerPool.query('SELECT * FROM flower_products WHERE id = $1', [id]);
        res.status(200).json(result.rows[0]);
   
    }
    catch(error){
        console.error("There was an error: " + error.message);
        res.status(500).json({message: 'Database error'});
    }
});

async function insertPhotos(db, productId, photos) {
    const { rows } = await db.query(
        'SELECT COALESCE(MAX(position), 0) AS max_pos FROM product_images WHERE product_id = $1',
        [productId]
    );
    let pos = Number(rows[0].max_pos);

    for (const photo of photos) {
        pos++;
        await db.query(
            'INSERT INTO product_images (product_id, path, position) VALUES ($1, $2, $3)',
            [productId, `/uploads/${photo.filename}`, pos]
        );
    }
    
    return photos.length;
}

//TODO: Remove products
app.post('/api/add-product', requireRole('admin'), upload.array('photos', 12), async (req, res) => {
    const { name, description, price } = req.body;
    const photos = req.files ?? [];

    const client = await serverOwnerPool.connect();
    try {
        await client.query('BEGIN');

        const { rows } = await client.query(
            'INSERT INTO flower_products (name, description, price_cents) VALUES ($1, $2, $3) RETURNING id',
            [name, description, price]
        );
        const productId = rows[0].id;

        const photoCount = photos.length ? await insertPhotos(client, productId, photos) : 0;

        await client.query('COMMIT');

        res.status(201).json({ message: 'added product', product_id: productId, photos_added: photoCount });
    } catch (error) {
        await client.query('ROLLBACK');
        console.log(error);
        res.status(500).json({ message: 'failed to add product' });
    } finally {
        client.release();
    }
});

// TODO: Remove photos
app.post('/api/products/:id/photos', requireRole('admin'), upload.array('photos', 12), async (req, res) => {
    const productId = req.params.id;
    const photos = req.files ?? [];

    if (!photos.length) return res.status(400).json({ message: 'no photos sent' });

    try {
        const photoCount = await insertPhotos(serverOwnerPool, productId, photos);
        res.status(201).json({ message: 'added photos', photos_added: photoCount });
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: 'failed to add photos' });
    }
});

app.post('/api/switch-product-pos', requireRole('admin'), async (req, res) => { //TODO
    const product_id = Number(req.body.product_id);
    const holdingPos = Number(req.body.holdingPos);
    const targetPos = Number(req.body.targetPos);

    if (![product_id, holdingPos, targetPos].every(Number.isInteger) || holdingPos === targetPos) {
        return res.status(400).json({ error: "Invalid input" });
    }

    try{
        const result = await serverOwnerPool.query(`UPDATE product_images 
        SET position = CASE position
            WHEN $2 THEN $3
            WHEN $3 THEN $2
            END
        WHERE product_id = $1 AND position IN ($2, $3)
        RETURNING id, position;`, [product_id, holdingPos, targetPos]);

        if (result.rowCount !== 2) {
            return res.status(404).json({ error: "Both positions must exist" });
        }

        res.status(200).json({ok: true});
    }
    catch(error){
        console.error(error);
        res.status(500).json({ error: "Swap failed" });
    }
});



app.get('/api/products', async (req, res) => {
    try {
        const result = await shopUserPool.query('SELECT * FROM flower_products ORDER BY id');
        res.status(200).json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Database error' });
    }
});

app.post('/api/update-product/:id', requireRole('admin'), upload.array('photos', 12), async (req, res) => {
     const id = Number(req.params.id);
    const { name, description, price } = req.body;
    const photos = req.files ?? [];

    if (!Number.isInteger(id)) {
        return res.status(400).json({ message: 'Bad id' });
    }

    const client = await serverOwnerPool.connect();
    try {
        await client.query('BEGIN');

        const result = await client.query(
            `UPDATE flower_products
             SET name = $2, description = $3, price_cents = $4
             WHERE id = $1`,
            [id, name, description, Number(price)]
        );

        if (result.rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Product not found' });
        }

        const photoCount = photos.length ? await insertPhotos(client, id, photos) : 0;

        await client.query('COMMIT');
        res.status(200).json({ message: 'Success', photos_added: photoCount });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.log(error);
        res.status(500).json({ message: 'Server Error' });
    } finally {
        client.release();
    }
});

app.post('/api/logout', requireLoggedIn, (req, res) => {
    req.session.destroy((err) => {
        if (err) return res.status(500).json({ error: "Logout failed" });
        res.clearCookie("connect.sid");
        res.json({ ok: true });
    });
});

app.post('/api/login', async (req, res) => {
    if (req.session.userId) { // fixed: was userID
        return res.status(409).json({ message: 'Already logged in. Please sign out first.' });
    }

    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: 'Username and password required' });
    }

    try {
        const result = await serverOwnerPool.query(
            'SELECT id, role, password FROM accounts WHERE username = $1',
            [username]
        );

        const userInfo = result.rows[0];
        if (!userInfo || !(await bcrypt.compare(password, userInfo.password))) {
            console.log("called");
            return res.status(401).json({ message: 'Incorrect username or password' });
        }
        req.session.regenerate((err) => {
            if (err) return res.status(500).json({ message: 'Server error' });

            req.session.userId = userInfo.id;
            req.session.role = userInfo.role;

            const redirect = userInfo.role === 'admin' ? '/owner-shop' : '/';
            res.status(200).json({ message: 'success', redirect });
        });
    } catch (error) {
        console.error('Error message:', error.message);
        res.status(500).json({ message: 'Server error' });
    }
});

app.get('/api/me', (req, res) => {
    if (req.session && req.session.userId) {
        // User is logged in
        res.json({ 
            loggedIn: true, 
            user: { 
                id: req.session.userId, 
                role: req.session.role 
            } 
        });
    } else {
        // User is not logged in
        res.json({ loggedIn: false });
    }
});
//cant make 2 accounts with the same username
app.post('/api/register', async (req, res) => {
    if (req.session.userId) {
        return res.status(409).json({ message: 'Already logged in. Please sign out first.' });
    }

    const { username, password } = req.body;
    if (typeof username !== 'string' || typeof password !== 'string' || !username) {
        return res.status(400).json({ message: 'Username and password required' });
    }
    if (password.length < 12 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({ message: 'Password must be 12 to 72 characters' });
    }

    try {
        const hash = await bcrypt.hash(password, 12);
        await serverOwnerPool.query(
            `INSERT INTO accounts (username, password, role) VALUES ($1, $2, 'user')`,
            [username, hash]   // save the hash, not the password
        );
        res.status(201).json({ success: true });
    } catch (error) {
        if (error.code === '23505') {   // username already exists
            return res.status(409).json({ message: 'Username already taken' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

app.get('/api/get-basket', requireRole('user'), async (req, res) => {
    const customerId = req.session.userId;
    
    try{
        const result = await serverOwnerPool.query('SELECT * FROM basket_items WHERE customer_id = $1', [customerId]);
        const data = result.rows;  
        res.status(200).json(data);
    }
    catch(error){

        res.status(500).json({error: 'Server error'});
    }   
});

app.post('/api/add-to-basket', requireRole('user'), async (req, res) => {
    const customerId = req.session.userId;
    const productId = req.body.product_id;
    const quantity = req.body.quantity;
    try{
        const checkExistRes = await serverOwnerPool.query(`SELECT EXISTS (
            SELECT 1
            FROM basket_items
            WHERE customer_id = $1
            AND product_id = $2
        );`, [customerId, productId]);

        if(checkExistRes.rows[0].exists){
            const updateQtyRes = await serverOwnerPool.query(`UPDATE basket_items
            SET quantity = quantity + $3
            WHERE customer_id = $1
            AND product_id = $2;`, [customerId, productId, quantity]);
            res.status(200).json({success: 'updated item quantity'});
        }
        else{
            const addBasketRes = await serverOwnerPool.query('INSERT INTO basket_items (customer_id, product_id, quantity) VALUES ($1, $2, $3);', 
            [customerId, productId, quantity]);
            res.status(201).json({success: 'added to basket'});
        }
    }
    catch(error){
        console.log(error);
        res.status(500).json({error: 'Server error'});
    }  
});

app.post('/api/place-order', requireRole('user'), async (req, res) => {
    const customerId = req.session.userId;
    const paymentMethod = req.body.payment_method;

    if (paymentMethod !== 'prepaid' && paymentMethod !== 'COD') {
        return res.status(400).json({ error: "payment_method must be 'prepaid' or 'COD'" });
    }

    const client = await serverOwnerPool.connect();
    try {
        await client.query('BEGIN');

        const basket = await client.query(
            'SELECT product_id, quantity FROM basket_items WHERE customer_id = $1 FOR UPDATE',
            [customerId]
        );

        if (basket.rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Basket is empty' });
        }

        const orderRes = await client.query(
            `INSERT INTO orders (customer_id, payment_method)
             VALUES ($1, $2)
             RETURNING id, customer_id, created_at, status, payment_method`,
            [customerId, paymentMethod]
        );
        const order = orderRes.rows[0];

        const itemsRes = await client.query(
            `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
             SELECT $2, bi.product_id, bi.quantity, fp.price_cents
             FROM basket_items bi
             JOIN flower_products fp ON fp.id = bi.product_id
             WHERE bi.customer_id = $1
             RETURNING product_id, quantity, unit_price`,
            [customerId, order.id]
        );

        await client.query('DELETE FROM basket_items WHERE customer_id = $1', [customerId]);
        await client.query('COMMIT');

        const total = itemsRes.rows.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
        res.status(201).json({ order, items: itemsRes.rows, total });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.error(error);
        res.status(500).json({ error: 'Failed to place order' });
    } finally {
        client.release();
    }
});

app.get('/api/get-orders', requireRole('user'), async (req, res) => {
    const customerId = req.session.userId;

    try {
        const { rows } = await serverOwnerPool.query(
            `SELECT o.id, o.customer_id, o.created_at, o.status, o.payment_method,
                    COALESCE(
                        json_agg(
                            json_build_object(
                                'product_id', oi.product_id,
                                'quantity', oi.quantity,
                                'unit_price', oi.unit_price
                            ) ORDER BY oi.product_id
                        ) FILTER (WHERE oi.order_id IS NOT NULL),
                        '[]'
                    ) AS items
             FROM orders o
             LEFT JOIN order_items oi ON oi.order_id = o.id
             WHERE o.customer_id = $1
             GROUP BY o.id
             ORDER BY o.created_at DESC`,
            [customerId]
        );
        res.status(200).json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/get-all-orders', requireRole('admin'), async (req, res) => {
    try {
        const { rows } = await serverOwnerPool.query(
            `SELECT o.id, o.customer_id, a.username AS customer_username,
                    o.created_at, o.status, o.payment_method,
                    COALESCE(
                        json_agg(
                            json_build_object(
                                'product_id', oi.product_id,
                                'name', fp.name,
                                'quantity', oi.quantity,
                                'unit_price', oi.unit_price
                            ) ORDER BY oi.product_id
                        ) FILTER (WHERE oi.order_id IS NOT NULL),
                        '[]'
                    ) AS items,
                    COALESCE(SUM(oi.unit_price * oi.quantity), 0) AS total
             FROM orders o
             LEFT JOIN order_items oi ON oi.order_id = o.id
             LEFT JOIN flower_products fp ON fp.id = oi.product_id
             LEFT JOIN accounts a ON a.id = o.customer_id
             GROUP BY o.id, a.username
             ORDER BY o.created_at DESC`
        );
        res.status(200).json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

//TODO: customer profile (setup delivery pickup, name, ...)


app.listen(port, '0.0.0.0', () => {
    console.log(`opened at ${port}`);
})