// Convert the device sample rate to 16 kHz and transfer 40 ms at a time.
class VoiceInput extends AudioWorkletProcessor {
  constructor(){
    super();
    this.frame=new Int16Array(640);
    this.index=this.phase=this.sum=this.count=0;
    this.peak=this.hold=0;
  }
  process(inputs){
    const mono=inputs[0]?.[0];
    if(!mono)return true;
    for(const sample of mono){
      this.sum+=sample;this.count++;
      this.phase+=16000;
      if(this.phase<sampleRate)continue;
      this.phase-=sampleRate;
      this.frame[this.index++]=Math.round(32767*Math.max(-1,Math.min(1,this.sum/this.count)));
      this.peak=Math.max(this.peak,Math.abs(this.frame[this.index-1]));
      this.count=this.sum=0;
      if(this.index===640){
        // Keep soft word endings but avoid sending long stretches of silence.
        if(this.peak>80)this.hold=12;
        this.peak=0;
        if(this.hold>0){
          this.hold--;
          this.port.postMessage(this.frame.buffer,[this.frame.buffer]);
          this.frame=new Int16Array(640);
        }this.index=0;
      }
    }
    return true;
  }
}
registerProcessor('voice-input',VoiceInput);
