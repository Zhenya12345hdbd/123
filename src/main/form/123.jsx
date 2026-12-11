import { useVoiceRecorder } from '../hooks/useVoiceRecorder';

// Внутри компонента MessageInput:
const autoSendVoiceRef = useRef(false);

const {
  isRecording,
  formattedTime,
  startRecording,
  stopAndSend,
  cancelRecording,
} = useVoiceRecorder();

useEffect(() => {
  if (autoSendVoiceRef.current && pendingFiles.length > 0 && !isUploading) {
    autoSendVoiceRef.current = false;
    onImageSend?.('');
  }
}, [pendingFiles, isUploading, onImageSend]);

const handleMicClick = () => {
  startRecording((audioFile) => {
    autoSendVoiceRef.current = true;
    onImageSelect?.({ target: { files: [audioFile] } });
  });
};