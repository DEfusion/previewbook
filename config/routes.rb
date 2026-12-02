VcStorybookServer::Engine.routes.draw do
	get "render", to: "render#show"
	post "render", to: "render#show"
end
