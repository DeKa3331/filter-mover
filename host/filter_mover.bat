@echo off
where py >nul 2>nul && (py -3 -u "%~dp0filter_mover.py" %*) || (python -u "%~dp0filter_mover.py" %*)
