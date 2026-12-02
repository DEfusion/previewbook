Rails.application.routes.draw do
  mount VcStorybookServer::Engine => "/vc_storybook_server"
end
