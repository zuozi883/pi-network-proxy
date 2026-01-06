// fly-pi-proxy/index.js
const express = require('express');
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const app = express();
const PORT = process.env.PORT || 8080;
const PI_API = 'https://api.mainnet.minepi.com';

// 允许所有CORS请求（简单处理）
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    next();
});

// 健康检查
app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'pi-proxy', timestamp: new Date().toISOString() });
});

// 核心代理端点
app.get('/api/proxy', async (req, res) => {
    const endpoint = req.query.endpoint || '/network/stats';
    
    try {
        console.log(`Proxying request to: ${PI_API}${endpoint}`);
        const response = await fetch(`${PI_API}${endpoint}`);
        
        if (!response.ok) {
            throw new Error(`Pi API responded with status: ${response.status}`);
        }
        
        const data = await response.json();
        res.json({
            success: true,
            data: data,
            fetchedAt: new Date().toISOString()
        });
    } catch (error) {
        console.error('Proxy error:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// 专门为你的网页设计的简化端点
app.get('/api/network-stats', async (req, res) => {
    try {
        const response = await fetch(`${PI_API}/network/stats`);
        const data = await response.json();
        
        // 格式化为你的网页直接需要的数据
        res.json({
            blockHeight: data.ledger?.sequence || 0,
            totalTransactions: data.transactions || 0,
            totalAccounts: data.accounts || 0,
            networkStatus: 'normal'
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

app.get('/api/latest-blocks', async (req, res) => {
    try {
        const limit = req.query.limit || 4;
        const response = await fetch(`${PI_API}/blocks?order=desc&limit=${limit}`);
        const data = await response.json();
        res.json(data._embedded?.records || []);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch blocks' });
    }
});

app.listen(PORT, () => {
    console.log(`Pi Network Proxy running on port ${PORT}`);
});