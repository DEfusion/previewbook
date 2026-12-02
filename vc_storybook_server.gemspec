require_relative "lib/vc_storybook_server/version"

Gem::Specification.new do |spec|
  spec.name        = "vc_storybook_server"
  spec.version     = VcStorybookServer::VERSION
  spec.authors     = ["vc_storybook_server contributors"]
  spec.email       = ["devnull@example.com"]
  spec.homepage    = "https://example.com/vc_storybook_server"
  spec.summary     = "Render ViewComponents for Storybook and Chromatic"
  spec.description = "Mountable Rails engine that renders ViewComponents over HTTP for Storybook integration."
  spec.license     = "MIT"

  # Prevent pushing this gem to RubyGems.org. To allow pushes either set the "allowed_push_host"
  # to allow pushing to a single host or delete this section to allow pushing to any host.
  spec.metadata["allowed_push_host"] = "https://rubygems.org"

  spec.metadata["homepage_uri"] = spec.homepage
  spec.metadata["source_code_uri"] = spec.homepage
  spec.metadata["changelog_uri"] = "#{spec.homepage}/CHANGELOG.md"

  spec.files = Dir.chdir(File.expand_path(__dir__)) do
    Dir["{app,config,db,lib}/**/*", "MIT-LICENSE", "Rakefile", "README.md"]
  end

  spec.add_dependency "rails", ">= 7.1", "< 9.0"
  spec.add_dependency "view_component", ">= 3.0", "< 5.0"
end
