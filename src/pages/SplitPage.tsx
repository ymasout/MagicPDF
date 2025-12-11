import { useState } from 'react'

function SplitPage() {
  const [inputFile, setInputFile] = useState<string>('')
  const [ranges, setRanges] = useState<string>('')
  const [splitStatus, setSplitStatus] = useState<string>('')
  const [isSplitting, setIsSplitting] = useState(false)

  const handleSelectFile = async () => {
    try {
      const paths = await window.dialog?.openMergePdfs()
      if (paths && paths.length) {
        setInputFile(paths[0])
        setSplitStatus('')
      }
    } catch (err) {
      setSplitStatus(`打开文件对话框失败：${String(err)}`)
    }
  }

  const handleSplit = async () => {
    if (!inputFile) {
      setSplitStatus('请先选择要拆分的 PDF 文件。')
      return
    }

    setIsSplitting(true)
    setSplitStatus('正在拆分 PDF 文件，请稍候...')

    const rangesList = ranges
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    try {
      const res = await window.engine?.send({
        command: 'split',
        input_file: inputFile,
        // output_dir 留空，由后端默认使用输入文件所在目录
        ranges: rangesList.length ? rangesList : undefined,
      })
      const anyRes: any = res || {}
      if (anyRes.status === 'ok') {
        setSplitStatus('拆分成功！输出文件已保存在原 PDF 同目录下。')
      } else {
        setSplitStatus(
          `拆分失败。\n\n详细信息：${res ? JSON.stringify(res) : '未知错误'}`
        )
      }
    } catch (err) {
      setSplitStatus(`拆分出错：${String(err)}`)
    } finally {
      setIsSplitting(false)
    }
  }

  return (
    <div className="card" style={{ textAlign: 'left' }}>
      <h2>拆分 PDF</h2>
      <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>
        选择一个 PDF，并按页范围进行拆分；留空范围则默认按单页拆分。
      </p>

      <div style={{ marginTop: '1rem' }}>
        <button onClick={handleSelectFile}>选择要拆分的 PDF 文件...</button>
        <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', wordBreak: 'break-all' }}>
          当前文件：{inputFile || '(未选择)'}
        </p>
      </div>

      <div style={{ marginTop: '1rem' }}>
        <label style={{ fontSize: '0.875rem' }}>
          页范围（可选）：
          <input
            type="text"
            placeholder="例如: 1-3,5,7-8"
            value={ranges}
            onChange={(e) => setRanges(e.target.value)}
            style={{ marginLeft: '0.5rem', width: '60%' }}
          />
        </label>
      </div>

      <button
        onClick={handleSplit}
        disabled={isSplitting}
        style={{ marginTop: '0.75rem' }}
      >
        {isSplitting ? '正在拆分...' : '开始拆分'}
      </button>

      <p style={{ marginTop: '0.5rem', wordBreak: 'break-all' }}>{splitStatus}</p>
    </div>
  )
}

export default SplitPage
