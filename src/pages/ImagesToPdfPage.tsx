import { useState } from 'react'

function ImagesToPdfPage() {
  const [selectedImages, setSelectedImages] = useState<string[]>([])
  const [status, setStatus] = useState<string>('')
  const [isConverting, setIsConverting] = useState(false)

  const handleSelectImages = async () => {
    try {
      const paths = await window.dialog?.openImages()
      if (paths && paths.length) {
        setSelectedImages((prev) => {
          const merged = [...prev, ...paths]
          const unique = Array.from(new Set(merged))
          return unique
        })
        setStatus('')
      }
    } catch (err) {
      setStatus(`打开文件对话框失败：${String(err)}`)
    }
  }

  const handleConvert = async () => {
    if (!selectedImages.length) {
      setStatus('请先选择至少一张要合成的图片。')
      return
    }

    setIsConverting(true)
    setStatus('正在将图片合成为 PDF，请稍候...')

    try {
      const res = await window.engine?.send({
        command: 'images_to_pdf',
        input_files: selectedImages,
        // output_file 留空，由后端默认使用第一个图片所在目录 combined.pdf
      })
      const anyRes: any = res || {}
      if (anyRes.status === 'ok') {
        setStatus('合成成功！PDF 已保存在第一张图片所在目录。')
      } else {
        setStatus(
          `合成失败。\n\n详细信息：${res ? JSON.stringify(res) : '未知错误'}`
        )
      }
    } catch (err) {
      setStatus(`合成出错：${String(err)}`)
    } finally {
      setIsConverting(false)
    }
  }

  return (
    <div className="card" style={{ textAlign: 'left' }}>
      <h2>图片转 PDF</h2>
      <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>
        选择多张图片，按顺序合成为一个 PDF 文件。
      </p>

      <div style={{ marginTop: '1rem' }}>
        <button onClick={handleSelectImages}>选择要合成的图片文件...</button>
        <div style={{ marginTop: '0.5rem', fontSize: '0.875rem' }}>
          已选择图片：
          <ul>
            {selectedImages.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </div>

      <button
        onClick={handleConvert}
        disabled={isConverting}
        style={{ marginTop: '0.75rem' }}
      >
        {isConverting ? '正在合成...' : '开始合成'}
      </button>

      <p style={{ marginTop: '0.5rem', wordBreak: 'break-all' }}>{status}</p>
    </div>
  )
}

export default ImagesToPdfPage
