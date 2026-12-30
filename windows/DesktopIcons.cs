// 只读取桌面图标的位置和图片，不移动、不修改任何文件
using System;using System.Collections.Generic;using System.Drawing;using System.Drawing.Drawing2D;using System.Drawing.Imaging;using System.IO;using System.Runtime.InteropServices;using Microsoft.Win32;
static class DesktopIcons{
  [StructLayout(LayoutKind.Sequential)]public struct PT{public int X,Y;}
  [ComImport,Guid("85CB6900-4D95-11CF-960C-0080C7F4EE85"),InterfaceType(ComInterfaceType.InterfaceIsDual)]interface IShellWindows{
    int Count{get;}[return:MarshalAs(UnmanagedType.IDispatch)]object Item(object i);[return:MarshalAs(UnmanagedType.IUnknown)]object _NewEnum();
    void Register([MarshalAs(UnmanagedType.IDispatch)]object d,int h,int c,out int k);void RegisterPending(int t,ref object a,ref object b,int c,out int k);void Revoke(int k);void OnNavigate(int k,ref object l);void OnActivated(int k,bool a);
    [return:MarshalAs(UnmanagedType.IDispatch)]object FindWindowSW(ref object loc,ref object root,int cls,out int hwnd,int opt);}
  [ComImport,Guid("9BA05972-F6A8-11CF-A442-00A0C90A8F39")]class ShellWindows{}
  [ComImport,Guid("6D5140C1-7436-11CE-8034-00AA006009FA"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]interface ISvc{void QueryService(ref Guid s,ref Guid i,[MarshalAs(UnmanagedType.IUnknown)]out object o);}
  [ComImport,Guid("000214E2-0000-0000-C000-000000000046"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]interface IShellBrowser{
    void GetWindow(out IntPtr h);void CSH(bool b);void a1();void a2();void a3();void a4();void a5();void a6();void a7();void a8();void a9();void a10();void QueryActiveShellView([MarshalAs(UnmanagedType.IUnknown)]out object v);}
  [ComImport,Guid("000214E3-0000-0000-C000-000000000046"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]interface IOleWindow{void GetWindow(out IntPtr h);}
  [ComImport,Guid("1AF3A467-214F-4298-908E-06B03E0B39F9"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]interface IFolderView2{
    void GetCurrentViewMode(out uint m);void SetCurrentViewMode(uint m);void GetFolder(ref Guid i,[MarshalAs(UnmanagedType.IUnknown)]out object o);void Item(int i,out IntPtr p);void ItemCount(uint f,out int n);
    void Items(uint f,ref Guid i,out IntPtr o);void GetSelMark(out int i);void GetFocused(out int i);void GetItemPosition(IntPtr p,out PT q);void GetSpacing(ref PT q);void GetDefaultSpacing(out PT q);[PreserveSig]int GetAutoArrange();void SelectItem(int i,uint f);void SAP(uint n,IntPtr a,IntPtr b,uint f);
    void b1();void b2();void b3();void b4();void b5();void b6();void b7();void b8();void b9();void b10();void b11();void b12();void b13();void b14();void b15();void b16();void b17();void b18();void SetViewModeAndIconSize(int m,int s);void GetViewModeAndIconSize(out int m,out int s);}
  [ComImport,Guid("BCC18B79-BA16-442F-80C4-8A59C30C463B"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]interface IImg{[PreserveSig]int GetImage(PT s,int f,out IntPtr h);}
  [DllImport("shell32.dll")]static extern int SHCreateItemWithParent(IntPtr a,[MarshalAs(UnmanagedType.IUnknown)]object f,IntPtr p,ref Guid i,[MarshalAs(UnmanagedType.IUnknown)]out object o);
  [DllImport("user32.dll")]static extern bool ClientToScreen(IntPtr h,ref PT p);[DllImport("user32.dll")]static extern uint GetDpiForWindow(IntPtr h);[DllImport("gdi32.dll")]static extern bool DeleteObject(IntPtr h);
  [DllImport("gdi32.dll")]static extern int GetObject(IntPtr h,int n,ref BM b);[StructLayout(LayoutKind.Sequential)]struct BM{public int t,w,h,s;public short p,bpp;public IntPtr bits;}
  public class Icon{public string id;public int x,y,s,cw,ch;public string img;public Rectangle cell;public string patch;}
  static readonly Dictionary<string,string> cache=new Dictionary<string,string>();
  public static List<Icon> Read(Rectangle scr){
    var r=new List<Icon>();object loc=0,root=null;int hw;var sw=(IShellWindows)new ShellWindows();var d=sw.FindWindowSW(ref loc,ref root,8,out hw,1);if(d==null)return r;
    Guid sid=new Guid("4C96BE40-915C-11CF-99D3-00AA004AE837"),ib=typeof(IShellBrowser).GUID;object o;((ISvc)d).QueryService(ref sid,ref ib,out o);object v;((IShellBrowser)o).QueryActiveShellView(out v);
    IntPtr h;((IOleWindow)v).GetWindow(out h);var f=(IFolderView2)v;int n,mode,size;f.ItemCount(2,out n);f.GetViewModeAndIconSize(out mode,out size);var sp=new PT();f.GetSpacing(ref sp);float dpi=GetDpiForWindow(h)/96f;size=(int)Math.Round(size*dpi);int ox=Math.Max(0,(sp.X-size)/2),oy=(int)(2*dpi);   // 系统给的是格子左上角和缩放前的尺寸
    Guid isf=new Guid("000214E6-0000-0000-C000-000000000046"),isi=new Guid("43826D1E-E718-42EE-BC55-A1E261C37BFE");object fo;f.GetFolder(ref isf,out fo);
    using(var wall=Wall(scr))for(int i=0;i<n&&i<200;i++){IntPtr p=IntPtr.Zero;try{f.Item(i,out p);PT q;f.GetItemPosition(p,out q);ClientToScreen(h,ref q);var o0=q;q.X+=ox;q.Y+=oy;if(!scr.Contains(q.X+size/2,q.Y+size/2))continue;
        int len=Marshal.ReadInt16(p)&0xffff;var by=new byte[len];Marshal.Copy(p,by,0,len);string key=size+Convert.ToBase64String(by),png;   // 图片只取一次，之后用缓存
        if(!cache.TryGetValue(key,out png)){object it;if(SHCreateItemWithParent(IntPtr.Zero,fo,p,ref isi,out it)!=0)continue;IntPtr hb;if(((IImg)it).GetImage(new PT{X=size,Y=size},0,out hb)!=0)continue;try{using(var b=FromH(hb))png=Png(b);}finally{DeleteObject(hb);}cache[key]=png;}
        var ic=new Icon{x=q.X-scr.X,y=q.Y-scr.Y,s=size,img=png};
        ic.id=q.X+"_"+q.Y;ic.cell=new Rectangle(o0.X-scr.X,o0.Y-scr.Y,sp.X,sp.Y);if(wall!=null)using(var c=new Bitmap(ic.cell.Width,ic.cell.Height)){using(var g=Graphics.FromImage(c))g.DrawImage(wall,-ic.cell.X,-ic.cell.Y);ic.patch=Jpg(c);}r.Add(ic);
      }catch(COMException){}finally{if(p!=IntPtr.Zero)Marshal.FreeCoTaskMem(p);}}
    return r;}
  static Bitmap FromH(IntPtr h){var m=new BM();GetObject(h,Marshal.SizeOf(typeof(BM)),ref m);if(m.bpp!=32||m.bits==IntPtr.Zero)return Image.FromHbitmap(h);
    var b=new Bitmap(m.w,m.h,PixelFormat.Format32bppPArgb);var l=b.LockBits(new Rectangle(0,0,m.w,m.h),ImageLockMode.WriteOnly,b.PixelFormat);var row=new byte[m.w*4];for(int y=0;y<m.h;y++){Marshal.Copy(IntPtr.Add(m.bits,(m.h-1-y)*m.s),row,0,row.Length);Marshal.Copy(row,0,IntPtr.Add(l.Scan0,y*l.Stride),row.Length);}b.UnlockBits(l);return b;}
  static string Png(Image b){using(var m=new MemoryStream()){b.Save(m,ImageFormat.Png);return "data:image/png;base64,"+Convert.ToBase64String(m.ToArray());}}
  static string Jpg(Image b){using(var m=new MemoryStream()){b.Save(m,ImageFormat.Png);return "data:image/png;base64,"+Convert.ToBase64String(m.ToArray());}}
  // 按系统的铺法重画一份壁纸，图标被捏碎时用来垫在下面
  static Bitmap Wall(Rectangle s){try{string p=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),@"Microsoft\Windows\Themes\TranscodedWallpaper");
      var k=Registry.CurrentUser.OpenSubKey(@"Control Panel\Desktop");string st=(string)k.GetValue("WallpaperStyle","10");var o=new Bitmap(s.Width,s.Height,PixelFormat.Format32bppRgb);using(var g=Graphics.FromImage(o)){
        g.Clear(SystemColors.Desktop);if(File.Exists(p)&&!string.IsNullOrEmpty((string)k.GetValue("Wallpaper","")))using(var ms=new MemoryStream(File.ReadAllBytes(p)))using(var i=Image.FromStream(ms)){g.InterpolationMode=InterpolationMode.HighQualityBicubic;g.PixelOffsetMode=PixelOffsetMode.HighQuality;
          float a=(float)s.Width/i.Width,b=(float)s.Height/i.Height,z=st=="6"?Math.Min(a,b):st=="0"?1:Math.Max(a,b),w=i.Width*z,h=i.Height*z;if(st=="2"){w=s.Width;h=s.Height;}g.DrawImage(i,(s.Width-w)/2,(s.Height-h)/2,w,h);}}return o;}catch{return null;}}
}
