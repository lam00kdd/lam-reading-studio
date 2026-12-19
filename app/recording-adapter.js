const MIME_CANDIDATES = [
  'video/mp4;codecs="avc1.42E01E,mp4a.40.2"',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm'
];

const trackDetails = stream => stream.getTracks().map(track => ({
  kind: track.kind,
  state: track.readyState,
  enabled: track.enabled,
  muted: track.muted
}));

export class BrowserRecordingAdapter {
  async prepare({videoElement,withCamera=true,withMicrophone=true}) {
    if (!window.isSecureContext) throw new Error('Thiết bị cần secure context. Mở ứng dụng tại http://localhost.');
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera/microphone API không khả dụng trong ngữ cảnh này.');
    if (this.recorder&&this.recorder.state!=='inactive') throw new Error('Hãy dừng bản ghi trước khi chuẩn bị lại thiết bị.');
    this.preparedMedia=null;
    this.cameraStream?.getTracks().forEach(track=>track.stop());
    this.microphoneStream?.getTracks().forEach(track=>track.stop());
    this.cameraStream=null;this.microphoneStream=null;videoElement.pause();videoElement.srcObject=null;videoElement.classList.add('hidden');
    let cameraError='',microphoneWarning='';
    if(withCamera) {
      try {
        this.cameraStream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:720},height:{ideal:1280},facingMode:'user'},audio:false});
        const track=this.cameraStream.getVideoTracks().find(t=>t.readyState==='live'&&t.enabled);
        if(!track) throw new Error('Không có camera video track đang hoạt động.');
        videoElement.srcObject=this.cameraStream;await videoElement.play();
        if(!videoElement.videoWidth||!videoElement.videoHeight) await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error('Camera chưa phát khung hình.')),5000);videoElement.addEventListener('loadeddata',()=>{clearTimeout(timeout);resolve()},{once:true})});
      } catch(error) {cameraError=`Camera không khả dụng (${error.name||error.message}).`;this.cameraStream?.getTracks().forEach(track=>track.stop());this.cameraStream=null;videoElement.srcObject=null;}
    }
    if(withMicrophone) {
      try {this.microphoneStream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});}
      catch(error) {microphoneWarning=`Microphone không khả dụng (${error.name||error.message}).`;this.microphoneStream=null;}
    }
    this.preparedMedia={cameraRequested:withCamera,microphoneRequested:withMicrophone,cameraError,microphoneWarning};
    return {cameraTracks:this.cameraStream?.getVideoTracks().length||0,microphoneTracks:this.microphoneStream?.getAudioTracks().length||0,cameraError,microphoneWarning,trackStates:[...(this.cameraStream?.getTracks()||[]),...(this.microphoneStream?.getTracks()||[])].map(t=>({kind:t.kind,state:t.readyState,enabled:t.enabled}))};
  }

  async start({videoElement,canvas,onStop,onError,withCamera=true,withMicrophone=true,backgroundAudioStream=null}) {
    if (!window.isSecureContext) throw new Error('Ghi hình cần secure context. Mở ứng dụng tại http://localhost.');
    if (!window.MediaRecorder || typeof canvas.captureStream !== 'function') throw new Error('Trình duyệt thiếu MediaRecorder hoặc canvas.captureStream().');

    let cameraStream = this.cameraStream||null;
    let microphoneStream = this.microphoneStream||null;
    let captureStream = null;
    let mixedAudioStream = null;
    let microphoneWarning = this.preparedMedia?.microphoneWarning||'';
    try {
      if(!withCamera&&cameraStream){cameraStream.getTracks().forEach(t=>t.stop());cameraStream=null;this.cameraStream=null;if(videoElement.srcObject)videoElement.srcObject=null;}
      if(!withMicrophone&&microphoneStream){microphoneStream.getTracks().forEach(t=>t.stop());microphoneStream=null;this.microphoneStream=null;}
      if (withCamera || withMicrophone) {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera/microphone API không khả dụng trong ngữ cảnh này.');
        if (withCamera) {
          if(!cameraStream&&this.preparedMedia?.cameraRequested) throw new Error(this.preparedMedia.cameraError||'Camera chưa sẵn sàng. Hãy mở thiết bị hoặc tắt tùy chọn camera.');
          if(!cameraStream) cameraStream = await navigator.mediaDevices.getUserMedia({video:{width:{ideal:720},height:{ideal:1280},facingMode:'user'},audio:false});
          const inputVideo = cameraStream.getVideoTracks().find(t=>t.readyState==='live'&&t.enabled);
          if (!inputVideo) throw new Error('Không có camera video track đang hoạt động. Không thể tạo video.');
          videoElement.srcObject = cameraStream;
          await videoElement.play();
          await new Promise((resolve,reject)=>{
            if(videoElement.videoWidth>0&&videoElement.videoHeight>0)return resolve();
            const timeout=setTimeout(()=>reject(new Error('Camera chưa phát khung hình để ghép vào canvas.')),5000);
            videoElement.addEventListener('loadeddata',()=>{clearTimeout(timeout);resolve()},{once:true});
          });
        }
        if(withMicrophone&&!microphoneStream&&this.preparedMedia?.microphoneRequested) microphoneWarning=microphoneWarning||'Microphone chưa sẵn sàng; bản ghi sẽ không có tiếng nói.';
        else if(withMicrophone&&!microphoneStream) {
          try {microphoneStream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});}
          catch(error) {microphoneWarning=`Microphone không khả dụng (${error.name||error.message}); tiếp tục không có âm thanh.`;}
        }
      }

      // The compositor paints once synchronously before captureStream, then continues by rAF.
      const paint = canvas.getContext('2d',{alpha:false});
      if(!paint) throw new Error('Không tạo được canvas 2D.');
      if(canvas.width<2||canvas.height<2) throw new Error('Canvas có kích thước không hợp lệ.');
      captureStream = canvas.captureStream(24);
      const canvasVideoTrack = captureStream.getVideoTracks().find(t=>t.readyState==='live'&&t.enabled);
      if(!canvasVideoTrack) throw new Error('canvas.captureStream() không trả về video track đang hoạt động. Đã hủy trước khi tạo file.');
      if(typeof canvasVideoTrack.requestFrame==='function') canvasVideoTrack.requestFrame();

      const micTrack = withMicrophone?microphoneStream?.getAudioTracks().find(t=>t.readyState==='live'&&t.enabled):null;
      const backgroundTracks = backgroundAudioStream?.getAudioTracks().filter(t=>t.readyState==='live'&&t.enabled)||[];
      const audioInputs=[micTrack,...backgroundTracks].filter(Boolean);
      if(audioInputs.length>1){
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)throw new Error('Không thể trộn microphone, âm nền và MP3 mở đầu trong trình duyệt này.');
        const context=new Audio(),destination=context.createMediaStreamDestination();
        const sources=audioInputs.map(track=>context.createMediaStreamSource(new MediaStream([track]))),gains=sources.map(()=>context.createGain());
        gains.forEach((gain,index)=>{gain.gain.value=1;sources[index].connect(gain);gain.connect(destination)});
        await context.resume();
        mixedAudioStream=destination.stream;
        this.audioMixer={context,sources,gains,destination};
        captureStream.addTrack(mixedAudioStream.getAudioTracks()[0]);
      } else if(audioInputs.length===1) captureStream.addTrack(audioInputs[0]);
      const videoTracks=captureStream.getVideoTracks();
      const audioTracks=captureStream.getAudioTracks();
      if(videoTracks.length===0||videoTracks.some(t=>t.readyState!=='live')) throw new Error('Stream ghép không có video track live. Không tạo file.');

      let recorder=null, selectedMime='';
      for(const candidate of MIME_CANDIDATES) {
        if(!MediaRecorder.isTypeSupported(candidate)) continue;
        try {recorder=new MediaRecorder(captureStream,{mimeType:candidate});selectedMime=candidate;break;}
        catch { /* Try the next browser-reported supported option. */ }
      }
      if(!recorder) {
        try {recorder=new MediaRecorder(captureStream);selectedMime=recorder.mimeType||'';}
        catch(error){throw new Error(`Không khởi tạo được MediaRecorder: ${error.message}`)}
      }

      const supportedMime=recorder.mimeType||selectedMime;
      const extension=supportedMime.includes('mp4')?'mp4':supportedMime.includes('webm')?'webm':'';
      if(!extension) throw new Error(`MIME video không nhận diện được (${supportedMime||'không có'}); đã dừng để tránh tạo file sai đuôi.`);

      const chunks=[];
      recorder.ondataavailable=event=>{if(event.data?.size)chunks.push(event.data)};
      recorder.onerror=event=>{onError?.(event.error||new Error('MediaRecorder gặp lỗi.'));this.stop();};
      recorder.onstop=()=>{
        const chunkMime=chunks.find(c=>c.type)?.type||'';
        const blobMime=chunkMime||supportedMime;
        const blob=new Blob(chunks,{type:blobMime});
        const blobExtension=blobMime.includes('mp4')?'mp4':blobMime.includes('webm')?'webm':'';
        onStop?.({blob,mimeType:supportedMime,blobMime,extension:blobExtension,selectedMime,chunkCount:chunks.length,stream:captureStream,tracksAtStart:{video:videoTracks.map(t=>({state:'live',enabled:t.enabled})),audio:audioTracks.map(t=>({state:t.readyState,enabled:t.enabled}))}});
        this.release();
      };
      this.recorder=recorder;
      this.cameraStream=cameraStream;
      this.microphoneStream=microphoneStream;
      this.backgroundAudioStream=backgroundAudioStream;
      this.mixedAudioStream=mixedAudioStream;
      this.captureStream=captureStream;
      this.preparedMedia=null;
      recorder.start(1000);
      return {
        mimeType:supportedMime,
        selectedMime:selectedMime||'browser default',
        videoTracks:videoTracks.length,
        audioTracks:audioTracks.length,
        trackStates:trackDetails(captureStream),
        microphoneWarning:microphoneWarning||'',
        width:canvas.width,
        height:canvas.height,
        configuredFrameRate:24
      };
    } catch(error) {
      cameraStream?.getTracks().forEach(t=>t.stop());
      microphoneStream?.getTracks().forEach(t=>t.stop());
      backgroundAudioStream?.getTracks().forEach(t=>t.stop());
      captureStream?.getTracks().forEach(t=>t.stop());
      this.audioMixer?.context.close().catch(()=>{});
      this.audioMixer=null;
      this.preparedMedia=null;
      videoElement.srcObject=null;
      throw error;
    }
  }

  stop() {
    if(this.recorder&&this.recorder.state!=='inactive') this.recorder.stop();
    else this.release();
  }

  release() {
    this.cameraStream?.getTracks().forEach(t=>t.stop());
    this.microphoneStream?.getTracks().forEach(t=>t.stop());
    this.backgroundAudioStream?.getTracks().forEach(t=>t.stop());
    this.mixedAudioStream?.getTracks().forEach(t=>t.stop());
    this.audioMixer?.context.close().catch(()=>{});
    this.audioMixer=null;
    this.captureStream?.getTracks().forEach(t=>t.stop());
    this.cameraStream=null;
    this.microphoneStream=null;
    this.backgroundAudioStream=null;
    this.mixedAudioStream=null;
    this.captureStream=null;
    this.recorder=null;
    this.preparedMedia=null;
  }
}
