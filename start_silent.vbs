Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
strCurDir = fso.GetParentFolderName(WScript.ScriptFullName)

' 1. Start Backend in hidden window (0 = hidden)
WshShell.Run "cmd /c """ & strCurDir & "\start_backend.bat""", 0, False

' 2. Wait 3 seconds for database and backend initialization
WScript.Sleep 3000

' 3. Start Frontend in hidden window (0 = hidden)
WshShell.Run "cmd /c """ & strCurDir & "\start_frontend.bat""", 0, False

' 4. Wait 2 seconds for Vite React server
WScript.Sleep 2000

' 5. Automatically open the default web browser to the Frontend UI
WshShell.Run "http://localhost:3000"
