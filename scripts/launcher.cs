using System;
using System.IO;
using System.Diagnostics;
using System.Reflection;
using System.Windows.Forms;
class Hellnet {
  [STAThread] static void Main() {
    try {
      var dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"CyberAngel Hellnet");
      Directory.CreateDirectory(dir);
      var path = Path.Combine(dir,"Hellnet.html");
      using (var src = Assembly.GetExecutingAssembly().GetManifestResourceStream("Studio"))
      using (var dest = File.Create(path)) src.CopyTo(dest);
      foreach (var root in new[]{Environment.SpecialFolder.ProgramFilesX86,Environment.SpecialFolder.ProgramFiles,Environment.SpecialFolder.LocalApplicationData}) {
        var edge = Path.Combine(Environment.GetFolderPath(root),@"Microsoft\Edge\Application\msedge.exe");
        if(File.Exists(edge)){Process.Start(edge,"--app=\""+new Uri(path).AbsoluteUri+"\"");return;}
      }
      Process.Start(new ProcessStartInfo(path){UseShellExecute=true});
    } catch (Exception ex) {MessageBox.Show(ex.Message, "CyberAngel Hellnet");}
  }
}
