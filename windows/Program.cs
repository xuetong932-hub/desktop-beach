// 桌面小海滩：一层透明、鼠标可穿透的画面盖在桌面上。画面本身是网页，这里负责窗口、鼠标和桌面信息
using System;using System.Collections.Generic;using System.Drawing;using System.IO;using System.Reflection;using System.Runtime.InteropServices;using System.Text;using System.Threading;using System.Windows.Forms;using Microsoft.Web.WebView2.Core;
static class Program{
  public static readonly string Dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"DesktopBeach");
  static byte[] Res(string n){using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream(n))using(var m=new MemoryStream()){s.CopyTo(m);return m.ToArray();}}
  public static string Text(string n){return Encoding.UTF8.GetString(Res(n));}
  public static bool Zh=System.Globalization.CultureInfo.CurrentUICulture.Name.StartsWith("zh");public static string T(string zh,string en){return Zh?zh:en;}   // 默认跟随系统语言，页面里切换后会改
  public static string Name{get{return T("桌面小海滩","Desktop Beach");}}
  [STAThread]static void Main(string[] a){bool first;using(var mx=new Mutex(true,"DesktopBeach.One",out first)){if(!first)return;
      AppDomain.CurrentDomain.AssemblyResolve+=(s,e)=>e.Name.StartsWith("Microsoft.Web.WebView2.Core,")?Assembly.Load(Res("core.dll")):null;
      Directory.CreateDirectory(Dir);string l=Path.Combine(Dir,"WebView2Loader.dll");var b=Res("loader.dll");if(!File.Exists(l)||new FileInfo(l).Length!=b.Length)File.WriteAllBytes(l,b);
      Application.EnableVisualStyles();Run(a);}}
  static void Run(string[] a){try{Application.Run(new Beach(a));}catch(Exception e){MessageBox.Show(T("桌面小海滩没有启动成功：\n","Desktop Beach could not start:\n")+e.Message,Name);}}
}
static class W{
  [StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}
  [StructLayout(LayoutKind.Sequential)]public struct BLUR{public int f;public bool e;public IntPtr r;public bool t;}
  public delegate bool EnumP(IntPtr h,IntPtr l);
  [DllImport("user32.dll")]public static extern bool EnumWindows(EnumP p,IntPtr l);[DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);[DllImport("user32.dll")]public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern int GetClassName(IntPtr h,StringBuilder s,int n);[DllImport("user32.dll")]public static extern int GetWindowThreadProcessId(IntPtr h,out int p);
  [DllImport("user32.dll")]public static extern int GetWindowLong(IntPtr h,int i);[DllImport("user32.dll")]public static extern bool SetLayeredWindowAttributes(IntPtr h,int k,byte a,int f);
  [DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int g,int f);[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern IntPtr FindWindow(string c,string t);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);
  [DllImport("user32.dll")]public static extern bool RegisterHotKey(IntPtr h,int i,int m,int k);[DllImport("user32.dll")]public static extern bool UnregisterHotKey(IntPtr h,int i);
  [DllImport("dwmapi.dll")]public static extern int DwmGetWindowAttribute(IntPtr h,int a,out RECT r,int n);[DllImport("dwmapi.dll")]public static extern int DwmGetWindowAttribute(IntPtr h,int a,out int r,int n);
  [DllImport("dwmapi.dll")]public static extern int DwmEnableBlurBehindWindow(IntPtr h,ref BLUR b);[DllImport("gdi32.dll")]public static extern IntPtr CreateRectRgn(int a,int b,int c,int d);
}
// 几乎透明的一层，只在鼠标碰到可玩的东西时出现，用来接住鼠标，不抢键盘焦点
class Catcher:Form{
  public Action<string,Point> On;
  public Catcher(){FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;BackColor=Color.Black;Opacity=.01;TopMost=true;AutoScaleMode=AutoScaleMode.None;}
  protected override bool ShowWithoutActivation{get{return true;}}
  protected override CreateParams CreateParams{get{var c=base.CreateParams;c.ExStyle|=0x08000000|0x80|0x8;return c;}}
  protected override void WndProc(ref Message m){if(m.Msg==0x21){m.Result=(IntPtr)3;return;}base.WndProc(ref m);}
  protected override void OnMouseDown(MouseEventArgs e){On(e.Button==MouseButtons.Right?"right":"down",e.Location);}
  protected override void OnMouseUp(MouseEventArgs e){if(e.Button!=MouseButtons.Right)On("up",e.Location);}
  protected override void OnMouseMove(MouseEventArgs e){On("move",e.Location);}
}
class Beach:Form{
  CoreWebView2Controller ctl;CoreWebView2 web;readonly Catcher catcher=new Catcher();readonly NotifyIcon tray=new NotifyIcon();readonly System.Windows.Forms.Timer tick=new System.Windows.Forms.Timer();
  readonly bool test;Rectangle scr;Point last;int n,pid=System.Diagnostics.Process.GetCurrentProcess().Id;string winKey="";bool ready,full,off,hot;string cfg=Path.Combine(Program.Dir,"settings.json");Icon icon;
  public Beach(string[] a){test=Array.IndexOf(a,"--test")>=0;Text=Program.Name;FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;AutoScaleMode=AutoScaleMode.None;TopMost=true;BackColor=Color.Black;
    scr=Screen.PrimaryScreen.Bounds;Bounds=new Rectangle(scr.X,scr.Y,scr.Width,scr.Height-1);catcher.Bounds=Bounds;}
  protected override bool ShowWithoutActivation{get{return true;}}
  protected override CreateParams CreateParams{get{var c=base.CreateParams;c.ExStyle|=0x80000|0x20|0x80|0x08000000|0x8;return c;}}      // 分层、鼠标穿透、不进任务栏、不抢焦点
  protected override void OnPaintBackground(PaintEventArgs e){}
  protected override async void OnLoad(EventArgs e){base.OnLoad(e);
    try{W.SetLayeredWindowAttributes(Handle,0,255,2);var b=new W.BLUR{f=3,e=true,r=W.CreateRectRgn(0,0,-1,-1)};W.DwmEnableBlurBehindWindow(Handle,ref b);
      using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream("app.ico"))icon=new Icon(s);tray.Icon=icon;tray.Text=Program.Name;tray.Visible=true;TrayMenu();tray.MouseClick+=(o,m)=>{if(m.Button==MouseButtons.Left)Toggle();};
      W.RegisterHotKey(Handle,1,0x4000|1|2,(int)Keys.B);
      CoreWebView2Environment.SetLoaderDllFolderPath(Program.Dir);var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Program.Dir,"web"),new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required --disable-features=CalculateNativeWinOcclusion --disable-background-timer-throttling --disable-renderer-backgrounding"));
      ctl=await env.CreateCoreWebView2ControllerAsync(Handle);ctl.DefaultBackgroundColor=Color.Transparent;ctl.Bounds=new Rectangle(0,0,Width,Height);web=ctl.CoreWebView2;
      var st=web.Settings;st.AreDevToolsEnabled=test;st.AreDefaultContextMenusEnabled=false;st.IsZoomControlEnabled=false;st.IsStatusBarEnabled=false;
      web.WebMessageReceived+=(o,m)=>Got(m.TryGetWebMessageAsString());web.ProcessFailed+=(o,m)=>{if(m.ProcessFailedKind!=CoreWebView2ProcessFailedKind.BrowserProcessExited)Load();};Load();
      catcher.On=(k,p)=>Send("{\"t\":\"m\",\"k\":\""+k+"\",\"x\":"+p.X+",\"y\":"+p.Y+"}");tick.Interval=15;tick.Tick+=(o,x)=>Tick();tick.Start();
    }catch(WebView2RuntimeNotFoundException){tray.Visible=false;MessageBox.Show(Program.T("这台电脑缺少微软的 WebView2 组件。\n请到微软官网搜索“WebView2 运行时”安装后再打开。","This PC is missing Microsoft WebView2.\nSearch for \"WebView2 Runtime\" on Microsoft's website, install it, then open Desktop Beach again."),Program.Name);Close();}
    catch(Exception x){tray.Visible=false;MessageBox.Show(Program.T("没有启动成功：\n","Could not start:\n")+x.Message,Program.Name);Close();}}
  new void Load(){ready=false;winKey="";web.NavigateToString(Program.Text("page.html"));}
  void TrayMenu(){var m=new ContextMenuStrip();m.Items.Add(Program.T("显示 / 隐藏（Ctrl+Alt+B）","Show / hide (Ctrl+Alt+B)"),null,(o,e)=>Toggle());m.Items.Add(Program.T("全部复原","Restore everything"),null,(o,e)=>Send("{\"t\":\"heal\"}"));m.Items.Add(Program.T("退出","Quit"),null,(o,e)=>Close());tray.ContextMenuStrip=m;}
  void Toggle(){off=!off;Apply();}
  void Apply(){bool hide=off||full;Visible=!hide;if(hide)Hot(false,null);Send("{\"t\":\"show\",\"v\":"+(hide?"false":"true")+"}");}
  void Send(string j){if(ready)try{web.PostWebMessageAsJson(j);}catch(InvalidOperationException){}}
  void Hot(bool v,string c){if(v&&(off||full))return;if(c!=null)catcher.Cursor=c=="hand"?Cursors.Hand:c=="cross"?Cursors.Cross:Cursors.Default;if(v==hot)return;hot=v;if(v){if(!catcher.Visible)catcher.Show();W.SetWindowPos(catcher.Handle,(IntPtr)(-1),0,0,0,0,0x13);}else catcher.Hide();}
  void Got(string s){int i=s.IndexOf('|');string k=i<0?s:s.Substring(0,i),v=i<0?"":s.Substring(i+1);
    if(k=="ready"){ready=true;string c=File.Exists(cfg)?File.ReadAllText(cfg):"null";Send("{\"t\":\"init\",\"cfg\":"+(c.Trim().StartsWith("{")?c:"null")+",\"sys\":\""+(Program.Zh?"zh":"en")+"\",\"test\":"+(test?"true":"false")+"}");winKey="";Wins();}
    else if(k=="hot")Hot(true,v);else if(k=="cold")Hot(false,null);else if(k=="icons")Icons();else if(k=="lang"){Program.Zh=v=="zh";Text=tray.Text=Program.Name;TrayMenu();}else if(k=="save")File.WriteAllText(cfg,v);else if(k=="hide"){off=true;Apply();tray.ShowBalloonTip(3000,Program.T("桌面小海滩已收起","Desktop Beach is hidden"),Program.T("按 Ctrl+Alt+B 或点这个小图标叫它回来","Press Ctrl+Alt+B or click this icon to bring it back"),ToolTipIcon.None);}else if(k=="quit")Close();else if(k=="log"&&test)File.AppendAllText(Path.Combine(Program.Dir,"test.log"),v+"\n");}
  bool reading;void Icons(){if(reading)return;reading=true;var t=new Thread(()=>{var sb=new StringBuilder("{\"t\":\"icons\",\"l\":[");try{bool f=true;foreach(var i in DesktopIcons.Read(scr)){if(!f)sb.Append(',');f=false;sb.Append("{\"id\":\""+i.id+"\",\"x\":"+i.x+",\"y\":"+i.y+",\"s\":"+i.s+",\"img\":\""+i.img+"\",\"c\":["+i.cell.X+","+i.cell.Y+","+i.cell.Width+","+i.cell.Height+"],\"patch\":\""+i.patch+"\"}");}}catch(Exception e){if(test)File.AppendAllText(Path.Combine(Program.Dir,"test.log"),"icons "+e+"\n");}
      sb.Append("]}");if(test)File.WriteAllText(Path.Combine(Program.Dir,"icons.json"),sb.ToString());try{BeginInvoke((Action)(()=>{reading=false;Send(sb.ToString());}));}catch(InvalidOperationException){}});t.SetApartmentState(ApartmentState.STA);t.IsBackground=true;t.Start();}
  void Tick(){if(!ready)return;var p=Cursor.Position;if(p!=last&&!off&&!full){last=p;if(!hot)Send("{\"t\":\"cur\",\"x\":"+(p.X-scr.X)+",\"y\":"+(p.Y-scr.Y)+"}");}if(++n%6==0)Wins();
    if(n%130==0&&!off&&!full){var s=Screen.PrimaryScreen.Bounds;if(s!=scr){scr=s;Bounds=catcher.Bounds=new Rectangle(s.X,s.Y,s.Width,s.Height-1);ctl.Bounds=new Rectangle(0,0,Width,Height);}W.SetWindowPos(Handle,(IntPtr)(-1),0,0,0,0,0x13);if(hot)W.SetWindowPos(catcher.Handle,(IntPtr)(-1),0,0,0,0,0x13);}}
  // 可见窗口的位置（从上到下），只要矩形，不读标题和内容
  void Wins(){var sb=new StringBuilder();bool f=true;var fg=W.GetForegroundWindow();bool fs=false;W.EnumWindows((h,l)=>{if(!W.IsWindowVisible(h)||W.IsIconic(h))return true;int q;W.GetWindowThreadProcessId(h,out q);if(q==pid)return true;int ck;if(W.DwmGetWindowAttribute(h,14,out ck,4)==0&&ck!=0)return true;
      var cn=new StringBuilder(64);W.GetClassName(h,cn,64);string c=cn.ToString();if(c=="Progman"||c=="WorkerW"||c=="Shell_TrayWnd"||c=="Shell_SecondaryTrayWnd")return true;int ex=W.GetWindowLong(h,-20);if((ex&0x20)!=0||(ex&0x80)!=0&&(ex&0x8)!=0)return true;
      W.RECT r;if(W.DwmGetWindowAttribute(h,9,out r,16)!=0||r.R-r.L<120||r.B-r.T<60)return true;if(h==fg&&r.L<=scr.L()&&r.T<=scr.Top&&r.R>=scr.Right&&r.B>=scr.Bottom)fs=true;
      if(!f)sb.Append(',');f=false;sb.Append("["+h.ToInt64()+","+(r.L-scr.X)+","+(r.T-scr.Y)+","+(r.R-scr.X)+","+(r.B-scr.Y)+"]");return true;},IntPtr.Zero);
    if(fs!=full){full=fs;Apply();}var tb=W.FindWindow("Shell_TrayWnd",null);W.RECT t;int g=scr.Height;if(tb!=IntPtr.Zero&&W.IsWindowVisible(tb)&&W.GetWindowRect(tb,out t)&&t.R-t.L>scr.Width/2&&t.T>scr.Top+scr.Height/2)g=Math.Min(g,t.T-scr.Y);
    string s=sb+"|"+g;if(s==winKey)return;winKey=s;Send("{\"t\":\"wins\",\"g\":"+g+",\"l\":["+sb+"]}");}
  protected override void WndProc(ref Message m){if(m.Msg==0x312)Toggle();base.WndProc(ref m);}
  protected override void OnFormClosed(FormClosedEventArgs e){tray.Visible=false;tick.Stop();W.UnregisterHotKey(Handle,1);if(ctl!=null)ctl.Close();base.OnFormClosed(e);}
}
static class X{public static int L(this Rectangle r){return r.Left;}}
