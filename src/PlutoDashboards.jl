module PlutoDashboards

using HypertextLiteral: @htl, JavaScript
using Base64: base64encode

export Dashboard

source(path...) = (path = joinpath(@__DIR__, "..", path...); include_dependency(path); read(path, String))

const gridstack_js = source("assets", "gridstack-all.js")
const gridstack_css = source("assets", "gridstack.min.css")
const dashboard_js = source("src", "javascript", "dashboard.js")
icon_uri(name) = "data:image/svg+xml;base64," * base64encode(source("assets", "icons", name))
const dashboard_css = replace(source("src", "javascript", "dashboard.css"),
    r"url\(\"icons/([\w-]+\.svg)\"\)" => match -> "url(\"$(icon_uri(match[12:end-2]))\")")

"""
    Dashboard(; view = :notebook, loading_overlay = nothing, options...)

Enable dashboard mode in the notebook, which can be toggled via buttons in the header. 

# Keyword Arguments
- `view::Symbol=:notebook`: viewing mode at startup, one of `:notebook`, `:dashboard`
- `loading_overlay=nothing`: content shown over the dashboard while the notebook first runs (e.g. `md"Loading…"` or `@htl(...)`)
- `options...`: forwarded to [gridstack](https://github.com/gridstack/gridstack.js/tree/master/doc#grid-options). Defaults: `column=24`, `cellHeight=25`, `margin=4`, `float=true`.

# Example
```julia
Dashboard(view = :dashboard, float = false)
```
"""
struct Dashboard
    view::Symbol
    loading_overlay::Any
    gridstack::Dict{Symbol, Any}
end

Dashboard(; view = :notebook, loading_overlay = nothing, options...) =
    Dashboard(view, loading_overlay, Dict{Symbol, Any}(:column => 24, :cellHeight => 25, :margin => 4, :float => true, options...))

Base.show(io::IO, mime::MIME"text/html", dashboard::Dashboard) = show(io, mime, @htl("""
    $(HTML("<style>" * gridstack_css * dashboard_css * "</style>"))
    $(isnothing(dashboard.loading_overlay) ? nothing : @htl("<plutodashboards-loading-overlay hidden>$(dashboard.loading_overlay)</plutodashboards-loading-overlay>"))
    <script>
    $(JavaScript(gridstack_js))
    $(JavaScript(dashboard_js))
    mount({ currentScript, invalidation,
        getCellMetadataExperimental,
        setCellMetadataExperimental,
        deleteCellMetadataExperimental},
        $(dashboard.gridstack),
        $(String(dashboard.view)))
    </script>
"""))

end # module PlutoDashboards
