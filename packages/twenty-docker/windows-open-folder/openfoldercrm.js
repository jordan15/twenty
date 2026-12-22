// Runs under Windows Script Host (ES3 only, ASCII only).
var url = WScript.Arguments.length > 0 ? WScript.Arguments(0) : '';
var encodedPath = url.replace(/^openfoldercrm:\/\//i, '').replace(/\/$/, '');
var path;

try {
  path = decodeURIComponent(encodedPath);
} catch (error) {
  path = encodedPath;
}

// Folders only: opening a file from a web link could launch a program.
if (new ActiveXObject('Scripting.FileSystemObject').FolderExists(path)) {
  new ActiveXObject('Shell.Application').Open(path);
} else {
  new ActiveXObject('WScript.Shell').Popup(
    'Dossier introuvable ou inaccessible :\n' + path,
    0,
    'Twenty',
    48
  );
}
