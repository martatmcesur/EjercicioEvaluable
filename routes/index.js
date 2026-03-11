var express = require('express');
var router = express.Router();

const puntos = [
  { id: 1, nombre: 'Plaza del Obispo', direccion: 'PLAZA DEL OBISPO, 1', lat: 36.7205, lng: -4.4195 },
  { id: 2, nombre: 'Palacio de la Aduana', direccion: 'PLAZA DE LA ADUANA, 1', lat: 36.7209, lng: -4.4169 }
];

router.get('/', (req, res) => {
  res.render('index', { titulo: 'Monumentos de Málaga', puntos });
});

module.exports = router;
