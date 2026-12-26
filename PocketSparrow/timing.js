exports.page=elapsed=>{let t=elapsed%8000,remaining=t<2700?2700-t:8000-t;return remaining>660?0:remaining>440?1:remaining>220?2:3}
