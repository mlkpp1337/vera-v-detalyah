Pod::Spec.new do |s|
  s.name           = 'WidgetBridge'
  s.version        = '1.0.0'
  s.summary        = 'Передаёт данные серии в iOS-виджет через реальную группу приложений'
  s.description    = 'Находит группу приложений из профиля подписи (Sideloadly/AltStore переименовывают её) и пишет данные виджета.'
  s.author         = ''
  s.homepage       = 'https://github.com/mlkpp1337/vera-v-detalyah'
  s.license        = { type: 'MIT' }
  s.platform       = :ios, '15.1'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
  s.source_files = '**/*.{h,m,swift}'
end
