import { NavLink } from 'react-router-dom'
import { Files, Scissors, Image, FileImage, FileText } from 'lucide-react'
import './Sidebar.css'

const navItems = [
  { to: '/merge', label: '合并', icon: Files },
  { to: '/split', label: '拆分', icon: Scissors },
  { to: '/pdf-to-images', label: '转图片', icon: Image },
  { to: '/images-to-pdf', label: '图片转PDF', icon: FileImage },
  { to: '/extract-text', label: '提取文字', icon: FileText },
]

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="sidebar-logo-main">MagicPDF</span>
      </div>
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                'sidebar-link' + (isActive ? ' sidebar-link-active' : '')
              }
            >
              <Icon className="sidebar-link-icon" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </aside>
  )
}

export default Sidebar
