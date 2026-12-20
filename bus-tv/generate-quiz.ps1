$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$dir=Join-Path $PSScriptRoot '../bus/quiz-voice'
$voice=New-Object System.Speech.Synthesis.SpeechSynthesizer
$format=New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
$lines=Get-Content (Join-Path $dir 'lines.json') -Raw -Encoding UTF8 | ConvertFrom-Json
foreach($lang in 'zh','en'){
 if($lang -eq 'zh'){$voice.SelectVoice('Microsoft Huihui Desktop')}else{$voice.SelectVoice('Microsoft Zira Desktop')}
 $voice.Rate=-1
 foreach($line in $lines){
 if($line.lang -ne $lang){continue}
 $voice.SetOutputToWaveFile((Join-Path $dir $line.file),$format)
 $voice.Speak($line.text)
 $voice.SetOutputToNull()
 }
}
$voice.Dispose()
python (Join-Path $PSScriptRoot 'trim-quiz.py')