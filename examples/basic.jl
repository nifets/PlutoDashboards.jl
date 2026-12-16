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

# ╔═╡ f26ac034-f95a-11f1-a8e1-a50af4b70e85
begin
	import Pkg
	Pkg.activate(temp = true)
	Pkg.develop(path = "..")
	Pkg.add("PlutoUI")
	using PlutoDashboards, PlutoUI
end

# ╔═╡ 8a4efcd2-fdd6-4c0d-8754-3704c6db05fc
a=5

# ╔═╡ cbb4cdfb-3e25-477d-aad1-31f7759bbbe3
Dashboard()

# ╔═╡ fcb3559c-5611-4f75-8955-3a2671354447
# ╠═╡ [dashboard]
# ╠═╡ w = 2
# ╠═╡ y = 13
# ╠═╡ code = false
# ╠═╡ x = 3
@bindname n Slider(1:10, show_value=true)

# ╔═╡ d03e5fdb-d244-4c8c-954c-a85a22bceed0
# ╠═╡ [dashboard]
# ╠═╡ w = 1
# ╠═╡ y = 21
# ╠═╡ code = true
# ╠═╡ x = 4
n^2

# ╔═╡ Cell order:
# ╠═8a4efcd2-fdd6-4c0d-8754-3704c6db05fc
# ╠═f26ac034-f95a-11f1-a8e1-a50af4b70e85
# ╠═cbb4cdfb-3e25-477d-aad1-31f7759bbbe3
# ╠═fcb3559c-5611-4f75-8955-3a2671354447
# ╠═d03e5fdb-d244-4c8c-954c-a85a22bceed0
