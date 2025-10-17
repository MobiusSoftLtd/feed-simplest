const fs = require('fs');
const path = require('path');
const net = require('net');

(async () => {
  const symbolsPath = path.resolve(process.cwd(), 'symbols.json');

  if (!fs.existsSync(symbolsPath)) {
    console.error(`${symbolsPath} not found`);
    process.exit(1);
  }

  let symbols;

  try {
    const data = fs.readFileSync(symbolsPath, 'utf8');
    symbols = JSON.parse(data);
  } catch (error) {
    console.error(`Error reading ${symbolsPath}:`, error.message);
    process.exit(1);
  }

  if (!symbols || !symbols.length) {
    console.error(`symbols is empty`);
    return;
  }

  async function startSession(socket) {
    console.log('Connect from ' + socket.address().address);

    const prices = {};

    function randInt(min, max) {
      return Math.floor(min + Math.random() * (max + 1 - min));
    }

    function randBool(percentage = 50) {
      return randInt(0, 100) < percentage;
    }

    function randArrayElement(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }

    function send(message) {
      try {
        socket.write(`${message}\n`);
      } catch (e) {
        console.error(e.toString());
      }
    }

    function updatePrice({name, digits, ask, bid}) {
      if (!prices[name]) {
        prices[name] = {ask, bid};
      }

      const v = Math.pow(10, -digits) * randInt(1, 8) * (randBool() ? 1 : -1);

      prices[name].ask += v;
      prices[name].bid += v;

      send([
        name,
        Math.floor(Date.now() / 1000),
        prices[name].bid.toFixed(digits),
        prices[name].ask.toFixed(digits),
      ].join(' '));
    }

    function tick() {
      updatePrice(randArrayElement(symbols));
    }

    const interval = setInterval(tick, Math.ceil(1000 / symbols.length));

    socket.on('error', (e) => {
      console.error(e.toString());
    });

    socket.on('data', (data) => {
      console.log('data', data);
    });

    socket.on('close', () => {
      console.log('close');
      clearInterval(interval);
    });
  }

  const port = process.env.PORT || 3090;

  const server = net
    .createServer(startSession)
    .listen(port, () => {
    console.log(`Listen on ${port}`)
  });

  server.on('error', (err) => {
    console.error('error', err.toString());
  });
})();
