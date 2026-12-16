module PlutoDashboards

using HypertextLiteral: @htl, JavaScript

export Dashboard

source(path...) = (path = joinpath(@__DIR__, "..", path...); include_dependency(path); read(path, String))

const gridstack_js = source("assets", "gridstack-all.js")
const gridstack_css = source("assets", "gridstack.min.css")
const dashboard_js = source("src", "javascript", "dashboard.js")
const dashboard_css = source("src", "javascript", "dashboard.css")

struct Dashboard
    view::Symbol
    loading_overlay::Any
    gridstack::Dict{Symbol, Any}
end

Dashboard(; view = :notebook, loading_overlay = nothing, options...) =
    Dashboard(view, loading_overlay, Dict{Symbol, Any}(:column => 12, :cellHeight => 25, :margin => 4, :float => true, options...))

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
