import ctypes, ctypes.wintypes as wt, time
from ctypes import wintypes
from PIL import ImageGrab
user32=ctypes.windll.user32
try: user32.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))
except Exception: pass
hwnd=1573882
# minimize Settings (ApplicationFrameWindow 458912) to clear screen
user32.ShowWindow(458912, 6)
time.sleep(0.3)
# restore DriveCut
user32.ShowWindow(hwnd, 9)  # SW_RESTORE
time.sleep(0.8)
user32.SetForegroundWindow(hwnd)
time.sleep(0.6)
r=wintypes.RECT(); user32.GetWindowRect(hwnd, ctypes.byref(r)); print('rect', r.left,r.top,r.right,r.bottom)
cr=wintypes.RECT(); user32.GetClientRect(hwnd, ctypes.byref(cr)); print('client', cr.right, cr.bottom)
p=wintypes.POINT(); user32.ClientToScreen(hwnd, ctypes.byref(p)); print('client origin', p.x,p.y)
fg=user32.GetForegroundWindow(); print('fg', fg)
ImageGrab.grab().save(r'C:\Users\priya\dev\driveproject\artifacts\baseline\00-desktop-after-restore.png')
print('saved')
