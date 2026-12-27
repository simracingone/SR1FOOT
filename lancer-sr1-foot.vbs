Option Explicit
Dim fso, shell, root, electron
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
root = fso.GetParentFolderName(WScript.ScriptFullName)
electron = root & "\node_modules\electron\dist\electron.exe"
If Not fso.FileExists(electron) Then
  MsgBox "Electron n'est pas installé. Lancez installer.bat une première fois.", vbExclamation, "SR1 Foot"
  WScript.Quit 1
End If
shell.CurrentDirectory = root
shell.Run Chr(34) & electron & Chr(34) & " .", 1, False
