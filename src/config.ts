// Edit these three values, then build and upload.
export const CFG = {
  brand: '[Product name]',
  whatsapp: '91YOUR-WHATSAPP-NUMBER', // country code first, no plus sign
  email: 'YOUR-EMAIL-ADDRESS'
}

export const waHref = `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent('I would like a demo')}`
export const mailHref = `mailto:${CFG.email}?subject=${encodeURIComponent('Demo request')}`
