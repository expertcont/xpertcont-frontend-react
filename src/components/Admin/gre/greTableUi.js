import palette from '../../../theme/palette';
import '../transporte/common/trDataTableTheme';

export const greTableStyles={
  tableWrapper:{style:{borderRadius:palette.radius.listCard,overflow:'hidden',border:`1px solid ${palette.borderSoft}`,backgroundColor:palette.surface}},
  table:{style:{backgroundColor:palette.surface}},
  headRow:{style:{minHeight:'32px',backgroundColor:palette.surfaceAlt,color:palette.muted,borderBottom:`1px solid ${palette.borderSoft}`}},
  headCells:{style:{color:palette.muted,fontSize:'10.5px',fontWeight:900,textTransform:'uppercase',paddingLeft:'10px',paddingRight:'10px'}},
  rows:{style:{minHeight:'44px',backgroundColor:palette.surface,color:palette.text,borderBottom:`1px solid ${palette.borderSoft}`},
    highlightOnHoverStyle:{backgroundColor:palette.rowHover,color:palette.text,borderBottomColor:palette.borderSoft}},
  cells:{style:{fontSize:'12.5px',padding:'4px 10px'}},
  pagination:{style:{backgroundColor:palette.surface,color:palette.muted,borderTop:`1px solid ${palette.borderSoft}`}},
};
export const greTableInputSx={width:'100%',minWidth:0,
  '& .MuiInputBase-root':{bgcolor:palette.bg,color:palette.text,fontSize:'12.5px',minHeight:32,borderRadius:palette.radius.control},
  '& .MuiInputBase-inputSizeSmall':{paddingTop:'6px',paddingBottom:'6px'},
  '& .MuiOutlinedInput-notchedOutline':{borderColor:palette.border},
  '& .MuiSelect-icon':{color:palette.muted},
};
