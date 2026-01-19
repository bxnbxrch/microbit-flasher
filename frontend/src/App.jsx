import React, { useRef, useState } from 'react'

export default function MicrobitFlasher() {
  const fileInputRef = useRef(null)
  const [status, setStatus] = useState('Ready')
  const [loading, setLoading] = useState(false)
  const [buffer, setBuffer] = useState(null)
  const [fileName, setFileName] = useState('')

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      setBuffer(reader.result)
      setFileName(file.name)
      setStatus(`Loaded: ${file.name}`)
    }
    reader.readAsArrayBuffer(file) // official demo uses ArrayBuffer for flash
  }

  const handleFlash = async () => {
    if (!navigator.usb) {
      setStatus('✗ WebUSB not supported (Chrome/Edge)')
      return
    }
    if (!buffer) {
      setStatus('✗ Select .hex first')
      return
    }

    setLoading(true)
    setStatus('Requesting device...')

    try {
      // dynamically import the published dapjs package
      const DAPjs = await import('dapjs')

      // prompt browser WebUSB chooser
      const device = await navigator.usb.requestDevice({
        filters: [{ vendorId: 0x0D28 }]
      })

      setStatus('Connecting to micro:bit...')
      const transport = new DAPjs.WebUSB(device)
      const daplink = new DAPjs.DAPLink(transport)

      daplink.on(DAPjs.DAPLink.EVENT_PROGRESS, (pct) => {
        setStatus(`Flashing ${fileName}: ${Math.round(pct * 100)}%`)
      })

      // connect to device
      await daplink.connect()

      setStatus(`Flashing ${fileName}...`)
      // actually flash the firmware buffer
      await daplink.flash(buffer)

      setStatus('Finalizing...')
      await daplink.disconnect()

      setStatus('✓ Flash successful!')
      fileInputRef.current.value = ''
      setBuffer(null)
      setFileName('')
    } catch (err) {
      console.error(err)
      const msg = err?.message || `${err}`
      setStatus(`✗ Error: ${msg}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ padding: 20, fontFamily: 'system-ui' }}>
      <h1>Microbit Flasher</h1>
      <input
        ref={fileInputRef}
        type="file"
        accept=".hex"
        onChange={handleFileChange}
        disabled={loading}
      />
      <br />
      <button onClick={handleFlash} disabled={loading || !buffer}>
        Select & Flash
      </button>
      <p>{status}</p>
    </div>
  )
}
