set -e
adb install test.apk
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n fr.smhsmp.launcher/.Main
sleep 30
adb exec-out screencap -p > accueil.png
# menu de gauche : Videos puis Classement (ecran 2400x1080)
adb shell input tap 190 450; sleep 8; adb exec-out screencap -p > videos.png
adb shell input tap 190 600; sleep 8; adb exec-out screencap -p > classement.png
adb shell pidof fr.smhsmp.launcher
! adb logcat -d | grep -A8 'FATAL EXCEPTION'
