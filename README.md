In app.js:

1. Remove all browser confirm() and alert() - they cause "classhub2.vercel.app says" popup

2. Create custom modals in DOM after readerModal:
   - #appConfirm with title, message, Cancel + Delete buttons
   - #appAlert with message and OK button
   Style: fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center, inner card bg-[#1a1a2e] border border-white/10 rounded-2xl p-6

3. Add global functions:
   let _confirmAction = null
   window.showConfirm = (title, msg, onOk) => show modal and store onOk
   window.closeConfirm = () => hide modal
   window.showAlert = (msg) => show alert modal
   window.closeAlert = () => hide alert

4. Change window.del from:
   if(!confirm("Delete this?")) return
   To:
   showConfirm("Delete this?", "Are you sure?", async () => { await sb.from(c).delete().eq("id",id); load() })

5. Replace every alert(error.message) with showAlert(error.message)

Do not use confirm or alert anywhere else.