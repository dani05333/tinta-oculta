@echo off
rem Abre Tinta Oculta en su propia ventana
start "" msedge --app="file:///%~dp0index.html" --start-maximized
