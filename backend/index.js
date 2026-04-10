const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.json());

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify([]));
}

// POST /event -> receives and saves events
app.post('/event', (req, res) => {
  try {
    const { userId, version, timestamp, type, pageName, buttonName, renderTime } = req.body;
    
    if (!userId || !version || !type) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const newEvent = {
      id: Date.now().toString(),
      userId,
      version,
      timestamp: timestamp || new Date().toISOString(),
      type,
      pageName,
      buttonName,
      renderTime,
    };

    const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
    data.push(newEvent);
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

    console.log(`Event tracked: ${type} on ${version}`);
    res.status(201).json({ message: 'Event saved successfully', event: newEvent });
  } catch (error) {
    console.error('Error saving event:', error);
    res.status(500).json({ error: 'Failed to save event' });
  }
});

// GET /metrics -> returns aggregated metrics
app.get('/metrics', (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    let data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));

    // Filter by date if provided
    if (startDate && endDate) {
      const start = new Date(startDate).getTime();
      const end = new Date(endDate).getTime() + 86399999; // add 23:59:59 hours to cover the whole day!
      data = data.filter(ev => {
        const evTime = new Date(ev.timestamp).getTime();
        return evTime >= start && evTime <= end;
      });
    }

    const metrics = {
      totalEvents: data.length,
      pageViews: {},
      renderTimes: {
        A: {},
        B: {}
      },
      buttonClicks: {
        A: {},
        B: {}
      },
      versionComparison: {
        A: { clicks: 0, views: 0 },
        B: { clicks: 0, views: 0 },
      }
    };

    data.forEach(ev => {
      // 1. Page views
      if (ev.type === 'page_view') {
        metrics.pageViews[ev.pageName] = (metrics.pageViews[ev.pageName] || 0) + 1;
        metrics.versionComparison[ev.version].views += 1;
      }
      
      // 2. Render times
      if (ev.type === 'render_time' && ev.renderTime) {
        if (!metrics.renderTimes[ev.version][ev.pageName]) {
          metrics.renderTimes[ev.version][ev.pageName] = { total: 0, count: 0 };
        }
        metrics.renderTimes[ev.version][ev.pageName].total += ev.renderTime;
        metrics.renderTimes[ev.version][ev.pageName].count += 1;
      }

      // 3. Button clicks
      if (ev.type === 'click') {
        if (!metrics.buttonClicks[ev.version][ev.buttonName]) {
          metrics.buttonClicks[ev.version][ev.buttonName] = 0;
        }
        metrics.buttonClicks[ev.version][ev.buttonName] += 1;
        metrics.versionComparison[ev.version].clicks += 1;
      }
    });

    // Calculate averages for render time
    const avgRenderTimes = { A: {}, B: {} };
    ['A', 'B'].forEach(version => {
      Object.keys(metrics.renderTimes[version]).forEach(page => {
        const { total, count } = metrics.renderTimes[version][page];
        avgRenderTimes[version][page] = count > 0 ? (total / count) : 0;
      });
    });

    // Determine the heaviest page overall
    let heaviestPage = { name: null, time: 0, version: null };
    ['A', 'B'].forEach(version => {
        Object.keys(avgRenderTimes[version]).forEach(page => {
            if(avgRenderTimes[version][page] > heaviestPage.time) {
                heaviestPage = { name: page, time: avgRenderTimes[version][page], version };
            }
        });
    });

    res.json({
      pageViews: metrics.pageViews,
      averageRenderTimes: avgRenderTimes,
      buttonClicks: metrics.buttonClicks,
      versionComparison: metrics.versionComparison,
      heaviestPage
    });
  } catch (error) {
    console.error('Error fetching metrics:', error);
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});

// Seed some initial data for testing
app.post('/seed', (req, res) => {
    const seedData = [];
    const pages = ['Home', 'Detalhes_Produto', 'Carrinho', 'Perfil'];
    const buttons = [
      'Clicou Produto: Fone AirPro Bluetooth', 'Clicou Produto: Mouse Gamer RGB', 'Banner Promocional',
      'Adicionar ao Carrinho', 'Comprar Agora', 'Botão de Compartilhar (Share)',
      'Lista de Desejos', 'Ver Desconto PIX', 'Ver Parcelamento no Cartão',
      'Botão Finalizar Compra', 'Ver Meus Pedidos', 'Oferta VIP (Perfil)', 'Acessar Configurações'
    ];
    
    // Generate recent events
    const now = Date.now();
    
    for(let i = 0; i < 200; i++) {
        const version = Math.random() > 0.5 ? 'A' : 'B';
        const isClick = Math.random() > 0.6;
        const isRender = !isClick && Math.random() > 0.5;
        const page = pages[Math.floor(Math.random() * pages.length)];
        // distribute within last 7 days
        const time = new Date(now - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString();
        
        let event = {
            id: i.toString(),
            userId: 'user_' + Math.floor(Math.random() * 100),
            version,
            timestamp: time,
            pageName: page,
        };

        if (isClick) {
            event.type = 'click';
            event.buttonName = buttons[Math.floor(Math.random() * buttons.length)];
        } else if (isRender) {
            event.type = 'render_time';
            event.renderTime = version === 'A' ? 100 + Math.random() * 50 : 80 + Math.random() * 60; // Version B slightly faster sometimes
        } else {
            event.type = 'page_view';
        }
        
        seedData.push(event);
    }
    
    fs.writeFileSync(DATA_FILE, JSON.stringify(seedData, null, 2));
    res.json({ message: 'Seed data generated', count: seedData.length });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Backend running on http://0.0.0.0:${PORT}`);
});
