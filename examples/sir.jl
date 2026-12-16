### A Pluto.jl notebook ###
# v1.0.4

using Markdown
using InteractiveUtils

# This Pluto notebook uses @bind for interactivity. When running this notebook outside of Pluto, the following 'mock version' of @bind gives bound variables a default value (instead of an error).
macro bind(def, element)
    #! format: off
    return quote
        local iv = try Base.loaded_modules[Base.PkgId(Base.UUID("6e696c72-6542-2067-7265-42206c756150"), "AbstractPlutoDingetjes")].Bonds.initial_value catch; b -> missing; end
        local el = $(esc(element))
        global $(esc(def)) = Core.applicable(Base.get, el) ? Base.get(el) : iv(el)
        el
    end
    #! format: on
end

# ╔═╡ 09719b10-05b0-4779-9209-813a3758bc70
# ╠═╡ [dashboard]
# ╠═╡ w = 10
# ╠═╡ y = 23
# ╠═╡ code = false
# ╠═╡ x = 12
begin
	import Pkg
	Pkg.activate(temp = true)
	Pkg.develop(path = "..")
	Pkg.add(["Catalyst", "OrdinaryDiffEqTsit5", "CairoMakie", "GraphMakie", "NetworkLayout", "PlutoUI"])
	using PlutoDashboards, Catalyst, OrdinaryDiffEqTsit5, GraphMakie, NetworkLayout, PlutoUI
	using CairoMakie: Figure, Axis, lines!, axislegend
end

# ╔═╡ deb6662e-f200-47d1-b007-16f2c2c237ab
Dashboard()

# ╔═╡ 7cf546b3-7a78-4f43-89e6-76e3b15c7cf2
# ╠═╡ [dashboard]
# ╠═╡ w = 14
# ╠═╡ y = 0
# ╠═╡ code = false
# ╠═╡ x = 4
md"# SIR model"

# ╔═╡ d118ad35-ca47-43f8-9121-223d9579aa55
# ╠═╡ [dashboard]
# ╠═╡ w = 6
# ╠═╡ y = 4
# ╠═╡ code = true
# ╠═╡ x = 10
sir = @reaction_network begin
	β, S + I --> 2I
	γ, I --> R
end

# ╔═╡ e084f999-4e88-45d5-8b2b-d1ffac6c7517
# ╠═╡ [dashboard]
# ╠═╡ w = 6
# ╠═╡ y = 4
# ╠═╡ code = false
# ╠═╡ x = 4
plot_network(sir)

# ╔═╡ dc8b74ff-4fe3-4790-95ba-3ceda5324216
# ╠═╡ [dashboard]
# ╠═╡ w = 6
# ╠═╡ y = 12
# ╠═╡ code = false
# ╠═╡ x = 12
@bindname β Slider(0.0001:0.0001:0.001, default = 0.0003, show_value = true)

# ╔═╡ 93381c81-1d14-4e29-be79-04212bfb7692
@bindname γ Slider(0.01:0.01:0.5, default = 0.1, show_value = true)

# ╔═╡ a0fd2454-0311-4631-a58d-fb21f2f86c53
solution = solve(ODEProblem(sir, [:S => 999, :I => 1, :R => 0], (0.0, 100.0), [:β => β, :γ => γ]), Tsit5())

# ╔═╡ a13b1170-beee-4226-81e6-7af855411427
# ╠═╡ [dashboard]
# ╠═╡ w = 10
# ╠═╡ y = 44
# ╠═╡ code = false
# ╠═╡ x = 4
let
	figure = Figure(size = (600, 400))
	axis = Axis(figure[1, 1]; xlabel = "days", ylabel = "people")
	foreach(species -> lines!(axis, solution.t, solution[species]; label = string(species), linewidth = 2), [:S, :I, :R])
	axislegend(axis)
	figure
end

# ╔═╡ dc368ad0-1745-4261-beb4-384c6524ce8a
# ╠═╡ [dashboard]
# ╠═╡ w = 6
# ╠═╡ y = 16
# ╠═╡ code = false
# ╠═╡ x = 10
md"**Peak infections:** $(round(Int, maximum(solution[:I]))) on day $(round(Int, solution.t[argmax(solution[:I])]))"

# ╔═╡ Cell order:
# ╠═09719b10-05b0-4779-9209-813a3758bc70
# ╠═deb6662e-f200-47d1-b007-16f2c2c237ab
# ╟─7cf546b3-7a78-4f43-89e6-76e3b15c7cf2
# ╠═d118ad35-ca47-43f8-9121-223d9579aa55
# ╠═e084f999-4e88-45d5-8b2b-d1ffac6c7517
# ╠═dc8b74ff-4fe3-4790-95ba-3ceda5324216
# ╠═93381c81-1d14-4e29-be79-04212bfb7692
# ╠═a0fd2454-0311-4631-a58d-fb21f2f86c53
# ╠═a13b1170-beee-4226-81e6-7af855411427
# ╠═dc368ad0-1745-4261-beb4-384c6524ce8a
