const express = require('express');
const cors = require('cors');
require('dotenv').config();

const tablesRouter = require('./routes/tables');
const claimsRouter = require('./routes/claims');
const estimatesRouter = require('./routes/estimates');
const invoicesRouter = require('./routes/invoices');
const authRouter = require('./routes/auth');
const claimImagesRouter = require('./routes/claim-images');
const estimateLineItemsRouter = require('./routes/estimate-line-items');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRouter);
app.use('/api', tablesRouter);
app.use('/api/claims', claimsRouter);
app.use('/api/estimates', estimatesRouter);
app.use('/api/invoices', invoicesRouter);
app.use('/api/claim-images', claimImagesRouter);
app.use('/api/estimate-line-items', estimateLineItemsRouter);

app.get('/', (req, res) => {
    res.send('Autorepair Pro API is running');
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
