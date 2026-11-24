const https = require('https');
https.get('https://www.datanyx.in/', (res) => {
  let d = '';
  res.on('data', c => d += c);
  res.on('end', () => {
    const idx = d.indexOf('site-menu');
    if (idx !== -1) {
      console.log(d.substring(idx - 100, idx + 2500));
    }
  });
});
