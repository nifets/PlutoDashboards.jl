using Test
using PlutoDashboards

render(dashboard) = sprint(show, MIME"text/html"(), dashboard)

@testset "rendering" begin
    html = render(Dashboard())
    @test occursin("GridStack", html)
    @test occursin(".grid-stack", html)
    @test occursin("function mount", html)
    @test occursin("--plutodashboards-", html)
    @test occursin("\"float\": true", html)
    @test occursin("\"notebook\"", html)
    @test !occursin("<plutodashboards-loading-overlay", html)
    @test !occursin("url(\"icons/", html)
end

@testset "keywords" begin
    html = render(Dashboard(view = :dashboard, loading_overlay = HTML("<p>loading</p>"), column = 36))
    @test occursin("\"dashboard\"", html)
    @test occursin("<plutodashboards-loading-overlay hidden><p>loading</p>", html)
    @test occursin("\"column\": 36", html)
end
