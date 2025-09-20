(function(Scratch) {
  'use strict';

  if (!Scratch.extensions.unsandboxed) {
    throw new Error('Esta extensión necesita permisos completos (unsandboxed).');
  }

  class MegaExtension {
    constructor() {
      this.serialPort = null;
      this.serialWriter = null;
      this.serialReader = null;
      this.arduinoTipo = null; // UNO, Mega, ESP32
      this.htmlContent = '';
      this.firmwareInstalado = false;
      this.bluetoothDevice = null;
      this.bluetoothServer = null;
    }

    getInfo() {
      return {
        id: 'megaExtFinal',
        name: 'Mega Extension Final',
        blocks: [
          // --- Navegador ---
          {opcode:'abrirURL', blockType:Scratch.BlockType.COMMAND, text:'abrir página [URL]', arguments:{URL:{type:Scratch.ArgumentType.STRING, defaultValue:'https://penguinmod.com'}}},
          {opcode:'abrirWebResolucion', blockType:Scratch.BlockType.COMMAND, text:'abrir web [URL] en resolución [ANCHO]x[ALTO]', arguments:{URL:{type:Scratch.ArgumentType.STRING, defaultValue:'https://penguinmod.com'}, ANCHO:{type:Scratch.ArgumentType.NUMBER, defaultValue:800}, ALTO:{type:Scratch.ArgumentType.NUMBER, defaultValue:600}}},
          {opcode:'descargarURL', blockType:Scratch.BlockType.COMMAND, text:'descargar desde [URL]', arguments:{URL:{type:Scratch.ArgumentType.STRING, defaultValue:'https://example.com/file.txt'}}},
          {opcode:'usarDNS', blockType:Scratch.BlockType.REPORTER, text:'usar DNS [DOMINIO]', arguments:{DOMINIO:{type:Scratch.ArgumentType.STRING, defaultValue:'example.com'}}},

          // --- Arduino ---
          {opcode:'seleccionarArduino', blockType:Scratch.BlockType.COMMAND, text:'seleccionar Arduino [TIPO]', arguments:{TIPO:{type:Scratch.ArgumentType.STRING, defaultValue:'Uno'}}},
          {opcode:'conectarArduino', blockType:Scratch.BlockType.COMMAND, text:'conectar Arduino'},
          {opcode:'pinHigh', blockType:Scratch.BlockType.COMMAND, text:'poner pin [PIN] HIGH', arguments:{PIN:{type:Scratch.ArgumentType.NUMBER, defaultValue:13}}},
          {opcode:'pinLow', blockType:Scratch.BlockType.COMMAND, text:'poner pin [PIN] LOW', arguments:{PIN:{type:Scratch.ArgumentType.NUMBER, defaultValue:13}}},
          {opcode:'serialEscribir', blockType:Scratch.BlockType.COMMAND, text:'serial escribir [TEXTO]', arguments:{TEXTO:{type:Scratch.ArgumentType.STRING, defaultValue:'Hola'}}},
          {opcode:'serialLeer', blockType:Scratch.BlockType.REPORTER, text:'leer serial'},
          {opcode:'usarBluetooth', blockType:Scratch.BlockType.COMMAND, text:'usar Bluetooth [TIPO]', arguments:{TIPO:{type:Scratch.ArgumentType.STRING, defaultValue:'ESP32'}}},
          {opcode:'instalarFirmware', blockType:Scratch.BlockType.COMMAND, text:'instalar firmware'},

          // --- Matriz LED ---
          {opcode:'matrixConfig', blockType:Scratch.BlockType.COMMAND, text:'matrix DIN() [DIN] CS() [CS] CLK() [CLK]', arguments:{DIN:{type:Scratch.ArgumentType.NUMBER, defaultValue:2}, CS:{type:Scratch.ArgumentType.NUMBER, defaultValue:3}, CLK:{type:Scratch.ArgumentType.NUMBER, defaultValue:4}}},

          // --- HTML ---
          {opcode:'crearHTML', blockType:Scratch.BlockType.REPORTER, text:'crear HTML con contenido [CONT]', arguments:{CONT:{type:Scratch.ArgumentType.STRING, defaultValue:'Hola Mundo'}}},
          {opcode:'convertirParrafo', blockType:Scratch.BlockType.REPORTER, text:'convertir [CONT] a párrafo HTML', arguments:{CONT:{type:Scratch.ArgumentType.STRING, defaultValue:'Texto aquí'}}},
          {opcode:'descargarHTML', blockType:Scratch.BlockType.COMMAND, text:'descargar HTML como [NOMBRE]', arguments:{NOMBRE:{type:Scratch.ArgumentType.STRING, defaultValue:'index.html'}}},
          {opcode:'abrirHTML', blockType:Scratch.BlockType.COMMAND, text:'abrir HTML generado'},

          // --- Multiplayer ---
          {opcode:'iniciarServer', blockType:Scratch.BlockType.COMMAND, text:'iniciar multiplayer server'},
          {opcode:'conectarLAN', blockType:Scratch.BlockType.COMMAND, text:'conectar a LAN [URL]', arguments:{URL:{type:Scratch.ArgumentType.STRING, defaultValue:'https://example.com'}}},

          // --- Aleatorio ---
          {opcode:'numAleatorio', blockType:Scratch.BlockType.REPORTER, text:'número aleatorio entre [A] y [B]', arguments:{A:{type:Scratch.ArgumentType.NUMBER, defaultValue:1},B:{type:Scratch.ArgumentType.NUMBER, defaultValue:100}}}
        ]
      };
    }

    // --- Navegador ---
    abrirURL(args){ window.open(args.URL,'_blank'); }
    abrirWebResolucion(args){ window.open(args.URL,'_blank',`width=${args.ANCHO},height=${args.ALTO}`); }
    descargarURL(args){ window.open(args.URL,'_blank'); }
    async usarDNS(args){
      try{
        const res = await fetch(`https://dns.google/resolve?name=${args.DOMINIO}`);
        const data = await res.json();
        if(data.Answer && data.Answer[0]) return data.Answer[0].data;
        return '0.0.0.0';
      }catch(e){ return 'Error DNS: '+e; }
    }

    // --- Arduino ---
    seleccionarArduino(args){ this.arduinoTipo=args.TIPO; alert('Arduino seleccionado: '+args.TIPO); }

    async conectarArduino(){
      if(!('serial' in navigator)){
        alert('Web Serial API no disponible en este navegador');
        return;
      }
      try{
        this.serialPort = await navigator.serial.requestPort();
        await this.serialPort.open({baudRate:9600});
        this.serialWriter = this.serialPort.writable.getWriter();
        this.serialReader = this.serialPort.readable.getReader();
        alert('Arduino conectado!');
      }catch(e){ alert('Error conectando Arduino: '+e); }
    }

    async pinHigh(args){ if(this.serialWriter) await this.serialWriter.write(new TextEncoder().encode(`PIN ${args.PIN} HIGH\n`)); }
    async pinLow(args){ if(this.serialWriter) await this.serialWriter.write(new TextEncoder().encode(`PIN ${args.PIN} LOW\n`)); }
    async serialEscribir(args){ if(this.serialWriter) await this.serialWriter.write(new TextEncoder().encode(args.TEXTO+'\n')); }
    async serialLeer(){ 
      if(!this.serialReader) return '';
      const {value, done} = await this.serialReader.read();
      if(done) return '';
      return new TextDecoder().decode(value);
    }

    async usarBluetooth(args){
      try{
        this.bluetoothDevice = await navigator.bluetooth.requestDevice({acceptAllDevices:true, optionalServices: ['00001101-0000-1000-8000-00805f9b34fb']});
        this.bluetoothServer = await this.bluetoothDevice.gatt.connect();
        alert('Bluetooth conectado: '+args.TIPO);
      }catch(e){ alert('Error Bluetooth: '+e); }
    }

    instalarFirmware(){ this.firmwareInstalado=true; alert('Firmware instalado (simulado)'); }

    // --- Matriz LED ---
    matrixConfig(args){ console.log(`Matriz configurada DIN:${args.DIN} CS:${args.CS} CLK:${args.CLK}`); alert('Matriz LED configurada (simulado)'); }

    // --- HTML ---
    crearHTML(args){ this.htmlContent=`<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Mi Página</title></head><body>${args.CONT}</body></html>`; return this.htmlContent; }
    convertirParrafo(args){ return `<p>${args.CONT}</p>`; }
    descargarHTML(args){ const blob=new Blob([this.htmlContent],{type:'text/html'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=args.NOMBRE; a.click(); }
    abrirHTML(){ if(!this.htmlContent){ alert('Primero crea HTML!'); return; } const newWin=window.open(); newWin.document.write(this.htmlContent); newWin.document.close(); }

    // --- Multiplayer ---
    iniciarServer(){ alert('Server multiplayer iniciado (simulado)'); console.log('Server LAN iniciado'); }
    conectarLAN(args){ alert('Conectado a LAN: '+args.URL+' (simulado)'); }

    // --- Aleatorio ---
    numAleatorio(args){ const a=Number(args.A), b=Number(args.B); return Math.floor(Math.random()*(b-a+1))+a; }
  }

  Scratch.extensions.register(new MegaExtension());
})(Scratch);
