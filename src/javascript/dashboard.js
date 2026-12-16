function mount({ currentScript, invalidation, getCellMetadataExperimental, setCellMetadataExperimental, deleteCellMetadataExperimental }, config, view) {
  const plutoCellWidth = 700

  const body = document.body.classList
  const notebook = document.querySelector("pluto-notebook")
  const cells = () => [...notebook.querySelectorAll(":scope > pluto-cell")]
  const tileOf = (target) => target.closest?.("pluto-notebook > pluto-cell[gs-x]") ?? null
  const previewOf = (target) => target.closest?.("pluto-notebook > pluto-cell.dash-preview") ?? null
  const editing = () => body.contains("dash-edit")
  const adding = () => editing() && body.contains("dash-adding")

  const foreignClass = (name) => /^(grid-stack|ui-|gs-|size-to-content|dash-)/.test(name)
  const gridstackClass = (name) => foreignClass(name) && !name.startsWith("dash-")
  const removeClasses = (element, predicate) => element.classList.remove(...[...element.classList].filter(predicate))

  const nativeSetAttribute = Element.prototype.setAttribute
  const nativeClassName = Object.getOwnPropertyDescriptor(Element.prototype, "className")
  const keepingForeignClasses = (element, write) => {
    const kept = [...element.classList].filter(foreignClass)
    write()
    if (kept.length) element.classList.add(...kept)
  }
  const keepForeignClasses = (cell) => {
    cell.setAttribute = function (name, value) {
      if (name !== "class") return nativeSetAttribute.call(this, name, value)
      keepingForeignClasses(this, () => nativeSetAttribute.call(this, name, value))
    }
    Object.defineProperty(cell, "className", {
      configurable: true,
      get() { return nativeClassName.get.call(this) },
      set(value) { keepingForeignClasses(this, () => nativeClassName.set.call(this, value)) },
    })
  }
  const releaseForeignClasses = (cell) => { delete cell.setAttribute; delete cell.className }
  const clearGridState = (cell) => {
    cell.removeAttribute("style")
    ;["gs-x", "gs-y", "gs-w", "gs-h", "gs-id"].forEach(attribute => cell.removeAttribute(attribute))
    removeClasses(cell, gridstackClass)
  }

  notebook.dashboardTeardown?.()
  cells().forEach(keepForeignClasses)
  body.add("dash-active")

  const grid = GridStack.init({ animate: false, ...config, staticGrid: true, acceptWidgets: false, resizable: { handles: "e" } }, notebook)
  grid._sortDom = () => grid
  const gridstackRemoveWidget = grid.removeWidget.bind(grid)
  grid.removeWidget = (elements, _removeDom, triggerEvent) => gridstackRemoveWidget(elements, false, triggerEvent)
  const rowsFor = (cell) => Math.ceil((cell.offsetHeight + grid.opts.marginTop + grid.opts.marginBottom) / grid.getCellHeight())
  const followHeight = new ResizeObserver(entries => entries
    .map(entry => entry.target)
    .filter(cell => cell.gridstackNode && cell.gridstackNode.h !== rowsFor(cell))
    .forEach(cell => grid.update(cell, { h: rowsFor(cell) })))
  const place = (cell, { x, y, w }) => {
    grid.makeWidget(cell, { x, y, w, h: 1 })
    followHeight.observe(cell)
  }
  const columnWidth = () => notebook.getBoundingClientRect().width / grid.getColumn()
  const newTileWidth = () => Math.max(1, Math.min(grid.getColumn(), Math.round(plutoCellWidth / columnWidth())))

  const metadata = (cell) => getCellMetadataExperimental("dashboard", { cell_id: cell.id })
  grid.batchUpdate()
  cells().forEach(cell => {
    const saved = metadata(cell)
    if (!saved) return
    cell.classList.toggle("dash-code", !!saved.code)
    place(cell, saved)
  })
  grid.batchUpdate(false)

  const save = (nodes) => editing() && nodes.forEach(({ el, x, y, w }) =>
    setCellMetadataExperimental("dashboard", { x, y, w, code: el.classList.contains("dash-code") }, { cell_id: el.id }))
  grid.on("change added", (_, nodes) => save(nodes))
  grid.on("dragstart resizestart", () => body.add("dash-dragging"))
  grid.on("dragstop resizestop", () => body.remove("dash-dragging"))
  grid.on("removed", (_, nodes) => nodes.forEach(({ el }) => {
    deleteCellMetadataExperimental("dashboard", { cell_id: el.id })
    followHeight.unobserve(el)
    requestAnimationFrame(() => { clearGridState(el); layoutSidebar() })
  }))


  const button = (className, title, onclick) => {
    const element = document.createElement("button")
    element.className = className
    element.title = title
    element.innerHTML = "<span></span>"
    element.onclick = onclick
    return element
  }
  const iconButton = (className, title, onclick) => button(`dash-icon-button ${className}`, title, onclick)
  const toolbar = (className, ...buttons) => {
    const element = document.createElement("header")
    element.className = `dash-toolbar ${className}`
    element.append(...buttons)
    return element
  }

  const sidebar = document.createElement("aside")
  sidebar.className = "dash-sidebar"
  const previewScale = parseFloat(getComputedStyle(document.body).getPropertyValue("--dash-preview-scale"))
  const previewGap = 12
  let sidebarScroll = 0
  const clearPreviews = () => notebook.querySelectorAll(":scope > pluto-cell.dash-preview").forEach(cell => {
    cell.classList.remove("dash-preview")
    cell.style.removeProperty("top")
    cell.style.removeProperty("clip-path")
  })
  const layoutSidebar = () => {
    if (!adding()) return clearPreviews()
    const viewTop = editToolbar.getBoundingClientRect().bottom
    const viewBottom = window.innerHeight
    const previews = cells().filter(cell => !cell.hasAttribute("gs-x"))
    previews.forEach(cell => cell.classList.add("dash-preview"))
    const heights = previews.map(cell => cell.offsetHeight * previewScale)
    const total = heights.reduce((sum, height) => sum + height + previewGap, previewGap)
    sidebarScroll = Math.min(sidebarScroll, Math.max(0, total - (viewBottom - viewTop)))
    previews.reduce((offset, cell, index) => {
      const top = viewTop + offset - sidebarScroll
      const hiddenTop = Math.max(0, viewTop - top) / previewScale
      const hiddenBottom = Math.max(0, top + heights[index] - viewBottom) / previewScale
      cell.style.top = `${top}px`
      cell.style.clipPath = `inset(${hiddenTop}px 0 ${hiddenBottom}px 0)`
      return offset + heights[index] + previewGap
    }, previewGap)
  }
  const scrollSidebar = (event) => {
    if (!adding() || !(sidebar.contains(event.target) || previewOf(event.target))) return
    sidebarScroll = Math.max(0, sidebarScroll + event.deltaY)
    layoutSidebar()
    event.preventDefault()
  }

  const ghost = document.createElement("div")
  ghost.className = "dash-ghost"
  const dragPreview = (event) => {
    const cell = previewOf(event.target)
    if (!adding() || !cell) return
    event.preventDefault()
    ghost.style.width = `${newTileWidth() * columnWidth()}px`
    ghost.style.height = `${cell.offsetHeight}px`
    const follow = (move) => { ghost.style.left = `${move.clientX}px`; ghost.style.top = `${move.clientY}px` }
    follow(event)
    document.body.append(ghost)
    cell.classList.add("dash-picked")
    body.add("dash-dragging")
    const drop = (up) => {
      window.removeEventListener("pointermove", follow)
      ghost.remove()
      cell.classList.remove("dash-picked")
      body.remove("dash-dragging")
      if (up.clientX >= sidebar.getBoundingClientRect().left) return
      const { x, y } = grid.getCellFromPixel({ left: up.pageX, top: up.pageY }, true)
      clearGridState(cell)
      cell.classList.remove("dash-preview")
      place(cell, { x, y, w: newTileWidth() })
      requestAnimationFrame(layoutSidebar)
    }
    window.addEventListener("pointermove", follow)
    window.addEventListener("pointerup", drop, { once: true })
  }

  let hoveredTile = null
  const codeButton = iconButton("dash-code-button", "Show or hide code", () => {
    hoveredTile.classList.toggle("dash-code")
    codeButton.classList.toggle("dash-code-shown", hoveredTile.classList.contains("dash-code"))
    save([grid.engine.nodes.find(node => node.el === hoveredTile)])
  })
  const removeButton = iconButton("dash-remove-button", "Remove from dashboard", () => {
    grid.removeWidget(hoveredTile)
    showTileControls(null)
  })
  const tileControls = document.createElement("div")
  tileControls.className = "dash-tile-controls"
  tileControls.append(codeButton, removeButton)
  const showTileControls = (tile) => {
    hoveredTile = tile
    tileControls.hidden = !tile
    if (!tile) return
    const rect = tile.getBoundingClientRect()
    codeButton.classList.toggle("dash-code-shown", tile.classList.contains("dash-code"))
    tileControls.style.left = `${rect.right + window.scrollX - 12}px`
    tileControls.style.top = `${rect.top + window.scrollY}px`
  }
  const trackHoveredTile = (event) => {
    if (tileControls.contains(event.target)) return
    showTileControls(editing() ? tileOf(event.target) : null)
  }

  const loadingOverlay = currentScript.parentElement.querySelector(":scope > .dash-loading-overlay")
  const busy = () => !!document.querySelector("pluto-cell.running, pluto-cell.queued")
  const hideLoadingOverlay = () => { loadingWatcher.disconnect(); loadingOverlay?.remove() }
  const loadingWatcher = new MutationObserver(() => busy() || hideLoadingOverlay())
  const showLoadingOverlay = () => {
    if (!loadingOverlay || notebook.dashboardLoaded || view === "notebook" || !busy()) return loadingOverlay?.remove()
    document.body.append(loadingOverlay)
    loadingOverlay.hidden = false
    loadingWatcher.observe(notebook, { subtree: true, attributes: true, attributeFilter: ["class"] })
  }

  const setMode = (mode) => {
    if (mode === "notebook") hideLoadingOverlay()
    body.toggle("dash-notebook", mode === "notebook")
    body.toggle("dash-edit", mode === "edit")
    body.toggle("dash-adding", mode === "edit")
    grid.setStatic(mode !== "edit")
    showTileControls(null)
    requestAnimationFrame(layoutSidebar)
  }
  const toggleAdding = () => { body.toggle("dash-adding"); requestAnimationFrame(layoutSidebar) }

  const dashboardButton = button("toggle_export dash-dashboard-button", "Dashboard mode", () => setMode("view"))
  const viewToolbar = toolbar("dash-view-toolbar",
    iconButton("dash-notebook-button", "Notebook mode", () => setMode("notebook")),
    iconButton("dash-edit-button", "Edit layout", () => setMode("edit")))
  const editToolbar = toolbar("dash-edit-toolbar",
    iconButton("dash-add-button", "Add cells", toggleAdding),
    iconButton("dash-done-button", "Done editing", () => setMode("view")))

  const ownElements = [sidebar, viewToolbar, editToolbar, tileControls]
  document.body.append(...ownElements)
  document.querySelector("nav#at_the_top > button.toggle_export").after(dashboardButton)
  const listeners = [
    ["wheel", scrollSidebar, { passive: false }],
    ["pointerdown", dragPreview, true],
    ["resize", layoutSidebar],
    ["mouseover", trackHoveredTile],
  ]
  listeners.forEach(([type, listener, options]) => window.addEventListener(type, listener, options))
  showLoadingOverlay()
  notebook.dashboardLoaded = true
  setMode(view === "notebook" ? "notebook" : "view")

  const teardown = () => {
    delete notebook.dashboardTeardown
    listeners.forEach(([type, listener, options]) => window.removeEventListener(type, listener, options))
    ;[...ownElements, dashboardButton].forEach(element => element.remove())
    followHeight.disconnect()
    hideLoadingOverlay()
    grid.destroy(false)
    cells().forEach(cell => {
      releaseForeignClasses(cell)
      clearGridState(cell)
      removeClasses(cell, foreignClass)
    })
    removeClasses(notebook, foreignClass)
    notebook.style.removeProperty("height")
    removeClasses(document.body, name => name.startsWith("dash-"))
  }
  notebook.dashboardTeardown = teardown
  invalidation.then(() => { if (notebook.dashboardTeardown === teardown) teardown() })
}
