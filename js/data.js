// ⚠️ Cambia este número por el WhatsApp real (formato internacional, sin + ni espacios).
export const WHATSAPP = '524770000000';

export const GROUPS = {
  solanaceas: 'Jitomate y tomate',
  chiles: 'Chiles',
  hoja: 'Hoja y crucíferas',
  cucurbitas: 'Cucurbitáceas',
};

// Días y charolas son referencias aproximadas; se ajustan por temporada y variedad.
export const CROPS = [
  {
    key: 'jitomate', name: 'Jitomate', sci: 'Solanum lycopersicum', group: 'solanaceas',
    types: 'Saladette · Bola · Cherry', days: '30–35', tray: '200 cavidades', harvest: 'Jitomate',
    desc: 'Tallo grueso, entrenudos cortos y hojas compuestas bien formadas. Lista para trasplante en campo abierto, malla sombra o invernadero.',
  },
  {
    key: 'tomate', name: 'Tomate verde', sci: 'Physalis philadelphica', group: 'solanaceas',
    types: 'Tomate de cáscara · Milpero', days: '25–30', tray: '200 cavidades', harvest: 'Tomate de cáscara',
    desc: 'El tomate de la salsa verde. Plántula vigorosa, de raíz compacta que arranca rápido después del trasplante.',
  },
  {
    key: 'cebollin', name: 'Cebollín', sci: 'Allium fistulosum', group: 'hoja',
    types: 'Cebolla de rabo · Manojo', days: '45–55', tray: '338 cavidades', harvest: 'Manojo',
    desc: 'Plántula multicelda uniforme, con hojas erectas y cepellón firme para un trasplante parejo en surco.',
  },
  {
    key: 'serrano', name: 'Chile serrano', sci: 'Capsicum annuum', group: 'chiles',
    types: 'Serrano · Tampiqueño', days: '40–50', tray: '200 cavidades', harvest: 'Chile serrano',
    desc: 'Hoja brillante, tallo firme y sistema radicular sano. Ideal para ciclos de primavera y otoño en el Bajío.',
  },
  {
    key: 'poblano', name: 'Chile poblano', sci: 'Capsicum annuum', group: 'chiles',
    types: 'Poblano · Ancho', days: '40–50', tray: '200 cavidades', harvest: 'Chile poblano',
    desc: 'Plántula de porte robusto y hoja ancha, pensada para establecer lotes uniformes desde el primer riego.',
  },
  {
    key: 'guero', name: 'Chile güero', sci: 'Capsicum annuum', group: 'chiles',
    types: 'Güero · Caribe · Húngaro', days: '40–50', tray: '200 cavidades', harvest: 'Chile güero',
    desc: 'Follaje verde claro y vigor parejo en toda la charola, con sanidad cuidada desde la germinación.',
  },
  {
    key: 'morron', name: 'Chile morrón', sci: 'Capsicum annuum', group: 'chiles',
    types: 'Rojo · Amarillo · Naranja', days: '40–50', tray: '200 cavidades', harvest: 'Pimiento morrón',
    desc: 'Para pimiento en invernadero o malla sombra. Plántula compacta y limpia, que llega al campo sin estrés.',
  },
  {
    key: 'brocoli', name: 'Brócoli', sci: 'Brassica oleracea var. italica', group: 'hoja',
    types: 'Híbridos de exportación', days: '30–35', tray: '338 cavidades', harvest: 'Pella de brócoli',
    desc: 'El cultivo insignia de Guanajuato. Hoja cerosa, tallo corto y raíz abundante para un arranque sin pausa.',
  },
  {
    key: 'lechuga', name: 'Lechuga', sci: 'Lactuca sativa', group: 'hoja',
    types: 'Romana · Orejona · Italiana', days: '25–30', tray: '338 cavidades', harvest: 'Cabeza de lechuga',
    desc: 'Roseta tierna y bien enraizada, producida con riego y nutrición controlados para cosechas parejas.',
  },
  {
    key: 'pepino', name: 'Pepino', sci: 'Cucumis sativus', group: 'cucurbitas',
    types: 'Slicer · Persa · Pepinillo', days: '18–22', tray: '72 cavidades', harvest: 'Pepino',
    desc: 'Cotiledones amplios y tallo grueso. Se entrega en el punto justo para evitar estrés de raíz en el trasplante.',
  },
  {
    key: 'sandia', name: 'Sandía', sci: 'Citrullus lanatus', group: 'cucurbitas',
    types: 'Con semilla · Sin semilla', days: '25–30', tray: '72 cavidades', harvest: 'Sandía',
    desc: 'Hoja lobulada, tallo firme y cepellón completo. Programamos la siembra para tu fecha de plantación.',
  },
];
