import React, { useState } from 'react'
import { CloudUpload, Trash2 } from 'lucide-react'

function MergePage() {
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [mergeStatus, setMergeStatus] = useState<string>('')
  const [isMerging, setIsMerging] = useState(false)

  const [fileInfos, setFileInfos] = useState<Record<string, number | null>>({})

  const refreshFileInfos = async (paths: string[]) => {
    try {
      const res = (await window.files?.getInfo?.(paths)) as
        | Array<{ path: string; size: number | null }>
        | undefined
      if (!res) return

      const map: Record<string, number | null> = {}
      for (const item of res) {
        map[item.path] = typeof item.size === 'number' ? item.size : null
      }
      setFileInfos(map)
    } catch (err) {
      console.error('Failed to get file info', err)
    }
  }

  const handleSelectFiles = async () => {
    try {
      const paths = await window.dialog?.openMergePdfs()
      if (paths && paths.length) {
        setSelectedFiles((prev) => {
          const merged = [...prev, ...paths]
          const unique = Array.from(new Set(merged))
          refreshFileInfos(unique)
          return unique
        })
        setMergeStatus('')
      } else {
        setSelectedFiles([])
        setMergeStatus('')
      }
    } catch (err) {
      setMergeStatus(`Failed to open file dialog: ${String(err)}`)
    }
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()

    const files = Array.from(event.dataTransfer.files || [])
    if (!files.length) return

    // 在 Electron 中 File 对象带有 path 字段，优先使用；否则退回 name
    const paths = files.map((f: any) => (typeof f.path === 'string' ? f.path : f.name))
    if (paths.length) {
      setSelectedFiles((prev) => {
        const merged = [...prev, ...paths]
        const unique = Array.from(new Set(merged))
        refreshFileInfos(unique)
        return unique
      })
      setMergeStatus('')
    }
  }

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
  }

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => {
      const next = prev.filter((_, i) => i !== index)
      // 同步清理 fileInfos 中多余的条目
      setFileInfos((old) => {
        const updated: Record<string, number | null> = {}
        for (const p of next) {
          updated[p] = old[p] ?? null
        }
        return updated
      })
      return next
    })
  }

  const handleMerge = async () => {
    if (!selectedFiles.length) {
      setMergeStatus('请先选择至少一个 PDF 文件。')
      return
    }
    const inputFiles = selectedFiles

    const firstPath = inputFiles[0]
    const lastSlashIndex = Math.max(firstPath.lastIndexOf('\\'), firstPath.lastIndexOf('/'))
    const baseDir = lastSlashIndex >= 0 ? firstPath.slice(0, lastSlashIndex) : ''
    const outputFile = baseDir ? `${baseDir}/merged.pdf` : 'merged.pdf'

    setIsMerging(true)
    setMergeStatus('正在合并 PDF 文件，请稍候...')

    try {
      const res = await window.engine?.send({
        command: 'merge',
        input_files: inputFiles,
        output_file: outputFile,
      })
      const anyRes: any = res || {}
      if (anyRes.status === 'ok') {
        const count = Array.isArray(anyRes.input_files)
          ? anyRes.input_files.length
          : inputFiles.length
        setMergeStatus(
          `合并成功！\n\n输出文件：${anyRes.output_file || outputFile}\n合并文件数：${count} 个。`
        )
      } else {
        setMergeStatus(
          `合并失败。\n\n详细信息：${res ? JSON.stringify(res) : '未知错误'}`
        )
      }
    } catch (err) {
      setMergeStatus(`合并出错：${String(err)}`)
    } finally {
      setIsMerging(false)
    }
  }

  return (
    <div className="card" style={{ textAlign: 'left' }}>
      <div className="page-header">
        <h2 className="page-title">合并 PDF</h2>
        <p className="page-subtitle">选择多个 PDF 文件并合并为一个新的 PDF 文件。</p>
      </div>

      <div className="section">
        <div className="section-heading">输入文件</div>
        <div className="section-body">
          <div
            className="dropzone"
            onClick={handleSelectFiles}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
          >
            <CloudUpload className="dropzone-icon" />
            <div className="dropzone-title">点击或拖拽 PDF 文件到此处</div>
            <div className="dropzone-subtitle">支持多文件，按选择顺序进行合并</div>
          </div>

          <div style={{ marginTop: '0.6rem' }}>
            <span style={{ fontSize: '0.86rem', opacity: 0.8 }}>已选择文件：</span>
            {selectedFiles.length === 0 ? (
              <span style={{ fontSize: '0.86rem', opacity: 0.6, marginLeft: '0.25rem' }}>
                暂未选择文件
              </span>
            ) : (
              <div className="file-list">
                {selectedFiles.map((path, index) => {
                  const name = path.split(/[/\\]/).pop() || path
                  const sizeBytes = fileInfos[path]
                  let sizeLabel = '未知'
                  if (typeof sizeBytes === 'number') {
                    if (sizeBytes < 1024 * 1024) {
                      sizeLabel = `${(sizeBytes / 1024).toFixed(1)} KB`
                    } else {
                      sizeLabel = `${(sizeBytes / 1024 / 1024).toFixed(2)} MB`
                    }
                  }
                  return (
                    <div key={`${path}-${index}`} className="file-item">
                      <div className="file-item-icon">PDF</div>
                      <div className="file-item-main">
                        <div className="file-item-name" title={path}>
                          {name}
                        </div>
                        <div className="file-item-meta">大小：{sizeLabel}</div>
                      </div>
                      <button
                        type="button"
                        className="file-item-remove"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleRemoveFile(index)
                        }}
                      >
                        <Trash2 className="file-item-remove-icon" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="section" style={{ marginTop: '1.25rem' }}>
        <div className="section-body">
          <button className="primary-button" onClick={handleMerge} disabled={isMerging}>
            {isMerging ? '正在合并...' : '合并PDF'}
          </button>
          <p className="status-text">{mergeStatus}</p>
        </div>
      </div>
    </div>
  )
}

export default MergePage
