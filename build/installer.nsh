!macro customCheckAppRunning
  ; Force-close any running DriveCut or bundled rclone processes before installing/updating
  nsExec::ExecToStack 'taskkill /F /IM "DriveCut.exe" /T'
  Pop $0
  Pop $1
  nsExec::ExecToStack 'taskkill /F /IM "rclone.exe" /T'
  Pop $0
  Pop $1
  Sleep 500
!macroend
