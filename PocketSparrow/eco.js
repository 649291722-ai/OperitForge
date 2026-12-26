exports.update=(s,d)=>{let n=d?.batteryLevel;s.low=Number.isFinite(n)&&n>=0&&n<=20&&d.batteryCharging===false};
exports.quiet=(s,t)=>s.cfg.eco!==false&&s.low&&!s.busy&&!s.intro&&!s.walk&&!s.drag&&!s.manual&&!(t<s.until||t<s.nativeUntil||t<s.cueUntil||t-s.down<1500)&&!(s.bp?.name&&s.orphan!==s.bp.at&&(!s.bp.end||t<s.bp.end));
exports.gap=(s,n)=>s.low&&s.cfg.eco!==false?2*n:n;
