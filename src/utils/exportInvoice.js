import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

const SCALE = 2 // retina quality
const CANVAS_WIDTH = 794 // A4 @ 96dpi, matches InvoiceCanvas

// The on-screen invoice may be shrunk with `transform: scale()` and clipped
// by its wrapper on narrow screens. html2canvas renders transformed text and
// clipped ancestors inconsistently, so exports differed by device. Instead we
// capture a pristine, untransformed copy mounted off-screen at full size, so
// every device produces the same image.
async function captureElement(elementId) {
  const source = document.getElementById(elementId)
  if (!source) throw new Error('Invoice canvas element not found')

  if (document.fonts?.ready) await document.fonts.ready

  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  Object.assign(host.style, {
    position: 'fixed',
    top: '0',
    left: '-10000px',
    width: `${CANVAS_WIDTH}px`,
    transform: 'none',
    pointerEvents: 'none',
    zIndex: '-1',
  })

  const clone = source.cloneNode(true)
  clone.removeAttribute('id')
  clone.style.transform = 'none'
  host.appendChild(clone)
  document.body.appendChild(host)

  try {
    const width = clone.offsetWidth
    const height = clone.offsetHeight
    return await html2canvas(clone, {
      scale: SCALE,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      width,
      height,
      windowWidth: Math.max(width, 1280),
      windowHeight: Math.max(height, 800),
      scrollX: 0,
      scrollY: 0,
    })
  } finally {
    host.remove()
  }
}

export async function downloadAsJpeg(elementId, filename) {
  const canvas = await captureElement(elementId)
  const dataUrl = canvas.toDataURL('image/jpeg', 0.95)
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = `${filename}.jpg`
  link.click()
}

export async function downloadAsPdf(elementId, filename) {
  const canvas = await captureElement(elementId)
  const imgData = canvas.toDataURL('image/jpeg', 0.95)

  // A4 dimensions in mm
  const pdfWidth = 210
  const pdfHeight = (canvas.height * pdfWidth) / canvas.width

  const pdf = new jsPDF({
    orientation: pdfHeight > pdfWidth ? 'portrait' : 'landscape',
    unit: 'mm',
    format: [pdfWidth, pdfHeight],
  })

  pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight)
  pdf.save(`${filename}.pdf`)
}
