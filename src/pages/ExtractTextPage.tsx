import { useState } from 'react'

function ExtractTextPage() {
  const [inputFile, setInputFile] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [isExtracting, setIsExtracting] = useState(false)
  const [extractedText, setExtractedText] = useState<string>('')
  const [pages, setPages] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<'all' | 'page'>('all')
  const [currentPageIndex, setCurrentPageIndex] = useState(0)

  const handleSelectFile = async () => {
    try {
      const paths = await window.dialog?.openMergePdfs()
      if (paths && paths.length) {
        setInputFile(paths[0])
        setStatus('')
        setExtractedText('')
        setPages([])
      }
    } catch (err) {
      setStatus(`打开文件对话框失败：${String(err)}`)
    }
  }

  const handleExportTxt = async () => {
    if (!inputFile) {
      setStatus('请先选择要导出的 PDF 文件。')
      return
    }

    setStatus('正在导出为 .txt 文本文件，请稍候...')
    try {
      const res: any = await window.engine?.send({
        command: 'extract_text',
        input_file: inputFile,
        save_to_file: true,
      })
      if (!res) {
        setStatus('导出时引擎没有返回结果。')
        return
      }
      if (res.status !== 'ok') {
        setStatus(`导出失败：${JSON.stringify(res)}`)
        return
      }
      const output = res.output_file as string | undefined
      if (output) {
        setStatus(`导出成功！文本已保存到：${output}`)
      } else {
        setStatus(
          `导出成功，但返回结果中没有 output_file 字段：${JSON.stringify(res)}`
        )
      }
    } catch (err) {
      setStatus(`导出出错：${String(err)}`)
    }
  }

  const handleExtract = async () => {
    if (!inputFile) {
      setStatus('请先选择要提取文字的 PDF 文件。')
      return
    }

    setIsExtracting(true)
    setStatus('正在提取文字，请稍候...')
    setExtractedText('')
    setPages([])

    try {
      const res: any = await window.engine?.send({
        command: 'extract_text',
        input_file: inputFile,
      })
      if (!res) {
        setStatus('提取文字时引擎没有返回结果。')
        return
      }

      if (res.status !== 'ok') {
        setStatus(`提取失败：${JSON.stringify(res)}`)
        return
      }

      const text = res.text as string | undefined
      const pagesFromRes = (res.pages as string[] | undefined) || []
      if (typeof text === 'string') {
        setExtractedText(text)
        setStatus('提取成功，可以在下方查看和复制文本。')
      } else {
        setStatus(
          `提取成功，但返回结果中没有 text 字段：${JSON.stringify(res)}`
        )
      }
      if (pagesFromRes.length) {
        setPages(pagesFromRes)
        setCurrentPageIndex(0)
      }
    } catch (err) {
      setStatus(`提取出错：${String(err)}`)
    } finally {
      setIsExtracting(false)
    }
  }

  const handleCopy = async () => {
    if (!extractedText) return
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(extractedText)
        setStatus('已复制到剪贴板。')
      } else {
        // Fallback for older environments
        const textarea = document.createElement('textarea')
        textarea.value = extractedText
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
        setStatus('已复制到剪贴板。')
      }
    } catch (err) {
      setStatus(`复制失败：${String(err)}`)
    }
  }

  return (
    <div className="card" style={{ textAlign: 'left' }}>
      <h2>提取文字</h2>
      <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>
        选择一个 PDF，在界面中直接查看并复制提取到的文本内容。
      </p>

      <div style={{ marginTop: '1rem' }}>
        <button onClick={handleSelectFile}>选择 PDF 文件...</button>
        <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', wordBreak: 'break-all' }}>
          当前文件：{inputFile || '(未选择)'}
        </p>
      </div>

      <button
        onClick={handleExtract}
        disabled={isExtracting}
        style={{ marginTop: '0.75rem' }}
      >
        {isExtracting ? '正在提取...' : '开始提取'}
      </button>

      <button
        onClick={handleExportTxt}
        disabled={!inputFile}
        style={{ marginTop: '0.75rem', marginLeft: '0.5rem' }}
      >
        导出为 .txt 文件
      </button>

      <p style={{ marginTop: '0.5rem', wordBreak: 'break-all' }}>{status}</p>

      {(extractedText || pages.length) && (
        <div style={{ marginTop: '1rem' }}>
          <div
            style={{
              marginBottom: '0.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.9rem', opacity: 0.8 }}>查看模式：</span>
              <select
                value={viewMode}
                onChange={(e) => setViewMode(e.target.value as 'all' | 'page')}
                style={{ fontSize: '0.85rem' }}
              >
                <option value="all">整篇</option>
                <option value="page" disabled={!pages.length}>
                  按页{!pages.length ? '（暂无页信息）' : ''}
                </option>
              </select>
              {viewMode === 'page' && pages.length > 0 && (
                <select
                  value={currentPageIndex}
                  onChange={(e) => setCurrentPageIndex(Number(e.target.value))}
                  style={{ fontSize: '0.85rem' }}
                >
                  {pages.map((_, idx) => (
                    <option key={idx} value={idx}>
                      第 {idx + 1} 页
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button onClick={handleCopy}>复制当前显示的文本</button>
          </div>

          <textarea
            readOnly
            value={
              viewMode === 'all'
                ? extractedText
                : pages[currentPageIndex] ?? ''
            }
            style={{
              width: '100%',
              minHeight: '260px',
              resize: 'vertical',
              fontFamily: 'monospace',
              fontSize: '0.9rem',
              boxSizing: 'border-box',
            }}
          />
        </div>
      )}
    </div>
  )
}

export default ExtractTextPage
