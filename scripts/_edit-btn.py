import re, pathlib

p = pathlib.Path(r'C:\Users\shisi\roh\src\layouts\AdminLayout.tsx')
s = p.read_text(encoding='utf-8')

old_btn = """            <button
              type="button"
              className="admin-search admin-search-trigger"
              aria-label="Buka perintah cepat (Ctrl+K)"
              aria-haspopup="dialog"
              onClick={() => setPaletteOpen(true)}
            >
              <span className="admin-search-icon" aria-hidden="true">
                <Search size={16} />
              </span>
              <span className="admin-search-placeholder">cari...</span>
              <kbd className="palette-kbd">Ctrl K</kbd>
            </button>
"""
assert old_btn in s, 'btn not found'
s = s.replace(old_btn, '', 1)

# insert a compact header in the sidebar head, above Brand
old_head = """        <div className="admin-sidebar-head">
          <Brand />
        </div>"""
assert old_head in s, 'head not found'
s = s.replace(old_head, """        <div className="admin-sidebar-head">
          <Brand />
          <button
            type="button"
            className="admin-palette-trigger"
            aria-label="Buka perintah cepat (Ctrl+K)"
            aria-haspopup="dialog"
            onClick={() => setPaletteOpen(true)}
          >
            <span className="admin-search-icon" aria-hidden="true">
              <Search size={16} />
            </span>
            <span className="admin-search-placeholder">cari...</span>
            <kbd className="palette-kbd">Ctrl K</kbd>
          </button>
        </div>""", 1)

p.write_text(s, encoding='utf-8')
print('ok')
