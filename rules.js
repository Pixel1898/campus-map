// Realtime Database rules, with the administrator's user id filled in. admin.html shows them ready to copy.
window.makeRules=uid=>{
  if(!/^[A-Za-z0-9]{10,128}$/.test(uid))throw Error('uid');
  const adm=`auth != null && auth.uid === '${uid}'`,maps=['cnu','sch','han','woo'].map(m=>`$map === '${m}'`).join(' || ');
  return JSON.stringify({rules:{
    // the switch that closes the maps for new students
    open:{'.read':true,'.write':adm,'.validate':'newData.isBoolean()'},
    // nothing is kept here: being able to read it is how a page knows it is the administrator
    admin:{'.read':adm},
    maps:{$map:{'.read':true,'.indexOn':'t',
      // one list per person: only they and the administrator can change it
      $uid:{
        '.write':`auth != null && (${maps}) && (auth.uid === '${uid}' || (auth.uid === $uid && (root.child('open').val() !== false || !newData.exists())))`,
        '.validate':"newData.hasChildren(['t', 'list'])",
        t:{'.validate':'newData.val() === now || newData.val() === data.val()'},
        // ten places, each a short text
        list:{$i:{'.validate':'$i.matches(/^[0-9]$/) && newData.isString() && newData.val().length <= 400'}},
        $other:{'.validate':false}}}}}},null,2)};
