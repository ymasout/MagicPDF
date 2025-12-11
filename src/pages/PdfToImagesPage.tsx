import { useState } from 'react'

function PdfToImagesPage() {
  const [inputFile, setInputFile] = useState<string>('')
  const [format, setFormat] = useState<'png' | 'jpg'>('png')
  const [status, setStatus] = useState<string>('')
  const [isConverting, setIsConverting] = useState(false)

  const handleSelectFile = async () => {
    try {
      const paths = await window.dialog?.openMergePdfs()
      if (paths && paths.length) {
        setInputFile(paths[0])
        setStatus('')
      }
    } catch (err) {
      setStatus(`打开文件对话框失败：${String(err)}`)
    }
  }

  const handleConvert = async () => {
    if (!inputFile) {
      setStatus('请先选择要转换的 PDF 文件。')
      return
    }

    setIsConverting(true)
    setStatus('正在将 PDF 转换为图片，请稍候...')

    try {
      const res = await window.engine?.send({
        command: 'pdf_to_images',
        input_file: inputFile,
        format,
        // output_dir 留空，由后端默认使用 <pdf同目录>/<文件名>_images
      })
      const anyRes: any = res || {}
      if (anyRes.status === 'ok') {
        setStatus('转换成功！图片已导出到 PDF 同目录下的 _images 文件夹中。')
      } else {
        setStatus(
          `转换失败。\n\n详细信息：${res ? JSON.stringify(res) : '未知错误'}`
        )
      }
    } catch (err) {
      setStatus(`转换出错：${String(err)}`)
    } finally {
      setIsConverting(false)
    }
  }

  return (
    <div className="card" style={{ textAlign: 'left' }}>
      <h2>PDF 转图片</h2>
      <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>
        选择一个 PDF，将每一页导出为 PNG/JPG 图片。
      </p>

      <div style={{ marginTop: '1rem' }}>
        <button onClick={handleSelectFile}>选择要转换的 PDF 文件...</button>
        <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', wordBreak: 'break-all' }}>
          当前文件：{inputFile || '(未选择)'}
        </p>
      </div>

      <div style={{ marginTop: '1rem', fontSize: '0.875rem' }}>
        输出格式：
        <label style={{ marginLeft: '0.5rem' }}>
          <input
            type="radio"
            name="img-format"
            value="png"
            checked={format === 'png'}
            onChange={() => setFormat('png')}
          />{' '}
          PNG
        </label>
        <label style={{ marginLeft: '0.75rem' }}>
          <input
            type="radio"
            name="img-format"
            value="jpg"
            checked={format === 'jpg'}
            onChange={() => setFormat('jpg')}
          />{' '}
          JPG
        </label>
      </div>

      <button
        onClick={handleConvert}
        disabled={isConverting}
        style={{ marginTop: '0.75rem' }}
      >
        {isConverting ? '正在转换...' : '开始转换'}
      </button>

      <p style={{ marginTop: '0.5rem', wordBreak: 'break-all' }}>{status}</p>
    </div>
  )
}

export default PdfToImagesPage
