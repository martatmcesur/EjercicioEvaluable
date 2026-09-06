var express = require('express');
var router = express.Router();

router.get('/', (req, res) => {
  res.render('index', { titulo: 'Monumentos de Málaga' });
});

module.exports = router;
