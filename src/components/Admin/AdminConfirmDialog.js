import React from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import { CheckCircle, Info, Error as ErrorIcon } from "@mui/icons-material";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import palette from "../../theme/palette";

const icons = {
  success: <CheckCircle sx={{ fontSize: 34, color: palette.success }} />,
  warning: <ErrorOutlineIcon sx={{ fontSize: 34, color: palette.warning }} />,
  info: <Info sx={{ fontSize: 34, color: palette.accent }} />,
  error: <ErrorIcon sx={{ fontSize: 34, color: palette.danger }} />,
};

const paperSx = (wide = false) => ({
  m: { xs: 1.5, sm: 2 },
  width: wide ? { xs: "calc(100vw - 24px)", sm: 560 } : { xs: "calc(100vw - 24px)", sm: 380 },
  maxWidth: "calc(100vw - 24px)",
  backgroundColor: palette.surface,
  color: palette.text,
  border: `1px solid ${palette.border}`,
  borderRadius: 2,
  boxShadow: "0 18px 48px rgba(0,0,0,0.34)",
  overflow: "hidden",
});

const confirmButtonSx = {
  minWidth: 118,
  height: 38,
  borderRadius: 2,
  backgroundColor: palette.accent,
  border: `1px solid ${palette.accent}`,
  color: palette.onAccent,
  boxShadow: "none",
  fontSize: "12px",
  fontWeight: 800,
  "&:hover": {
    backgroundColor: palette.accent,
    borderColor: palette.accent,
    boxShadow: "none",
  },
};

const cancelButtonSx = {
  minWidth: 118,
  height: 38,
  borderRadius: 2,
  backgroundColor: palette.chip,
  border: `1px solid ${palette.border}`,
  color: palette.text,
  fontSize: "12px",
  fontWeight: 800,
  "&:hover": {
    backgroundColor: palette.surfaceAlt,
  },
};

const AdminConfirmDialog = ({ open, options, onClose }) => {
  if (!options) return null;

  return (
    <Dialog
      open={open}
      onClose={() => onClose(false)}
      PaperProps={{ sx: paperSx(Boolean(options.content)) }}
    >
      <DialogTitle
        sx={{
          px: 2,
          py: 1.6,
          display: "grid",
          justifyItems: "center",
          gap: 0.8,
          textAlign: "center",
          borderBottom: `1px solid ${palette.borderSoft}`,
        }}
      >
        {options.icon && (
          <Box
            sx={{
              width: 42,
              height: 42,
              display: "grid",
              placeItems: "center",
              borderRadius: 2,
              backgroundColor: palette.chip,
            }}
          >
            {icons[options.icon]}
          </Box>
        )}
        <Typography sx={{ color: palette.text, fontSize: "17px", fontWeight: 700, lineHeight: 1.2 }}>
          {options.title}
        </Typography>
      </DialogTitle>

      {options.message && (
        <DialogContent
          sx={{
            px: 2,
            py: 1.5,
            color: palette.muted,
            fontSize: "13px",
            textAlign: "center",
            whiteSpace: "pre-line",
          }}
        >
          {options.message}
        </DialogContent>
      )}

      {options.content && (
        <DialogContent sx={{ px: 2, py: 1.5 }}>
          {options.content}
        </DialogContent>
      )}

      <DialogActions sx={{ px: 2, py: 1.5, justifyContent: "center", gap: 1 }}>
        {options.cancelText && (
          <Button onClick={() => onClose(false)} sx={cancelButtonSx}>
            {options.cancelText}
          </Button>
        )}
        {options.confirmText && (
          <Button onClick={() => onClose(true)} variant="contained" sx={confirmButtonSx}>
            {options.confirmText}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default AdminConfirmDialog;
