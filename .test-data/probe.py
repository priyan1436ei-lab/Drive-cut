import ctypes, ctypes.wintypes as wt
from ctypes import wintypes
user32=ctypes.windll.user32
try: user32.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))
except Exception as e: print("dpi ctx err", e)
EnumWindows=user32.EnumWindows
CB=ctypes.WINFUNCTYPE(ctypes.c_bool, wintypes.HWND, wintypes.LPARAM)
res=[]
def cb(hwnd,l):
    if not user32.IsWindowVisible(hwnd): return True
    n=user32.GetWindowTextLengthW(hwnd)
    buf=ctypes.create_unicode_buffer(n+1); user32.GetWindowTextW(hwnd,buf,n+1)
    cls=ctypes.create_unicode_buffer(256); user32.GetClassNameW(hwnd,cls,256)
    r=wintypes.RECT(); user32.GetWindowRect(hwnd,ctypes.byref(r))
    pid=wintypes.DWORD(); user32.GetWindowThreadProcessId(hwnd,ctypes.byref(pid))
    res.append((hwnd,buf.value,cls.value,(r.left,r.top,r.right,r.bottom),pid.value,bool(user32.IsIconic(hwnd)),bool(user32.IsZoomed(hwnd))))
    return True
EnumWindows(CB(cb),0)
for x in res:
    if x[1] or x[2] in ('Chrome_WidgetWin_1','CabinetWClass','Progman','Shell_TrayWnd'): print(x)
print('--- DPI ---')
try: print('sys dpi', user32.GetDpiForSystem())
except Exception as e: print(e)
print('--- cursor ---')
p=wintypes.POINT(); user32.GetCursorPos(ctypes.byref(p)); print(p.x,p.y)
print('--- metrics ---', user32.GetSystemMetrics(0), user32.GetSystemMetrics(1), user32.GetSystemMetrics(78), user32.GetSystemMetrics(79))
