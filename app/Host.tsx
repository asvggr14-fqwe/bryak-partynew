
'use client';

type HostProps = {
  message?: string;
  mood?: 'idle' | 'happy' | 'tease' | 'shock';
  speaking?: boolean;
};

export default function Host({
  message = 'Ну что, гении? Готовы показать, на что способны?',
  mood = 'idle',
  speaking = false,
}: HostProps) {
  return (
    <div className="host-wrap">
      <div className={`host ${mood} ${speaking ? 'speaking' : ''}`}>
        <div className="aura" />
        <div className="hair" />
        <div className="head">
          <div className="eyebrows">
            <span />
            <span />
          </div>
          <div className="glasses">
            <span />
            <span />
          </div>
          <div className="nose" />
          <div className="smile">
            <div className="teeth" />
          </div>
        </div>
        <div className="neck" />
        <div className="body">
          <div className="shirt" />
          <div className="tie" />
          <div className="lapel left" />
          <div className="lapel right" />
        </div>
        <div className="mic">🎤</div>
        <div className="hand">👋</div>
      </div>

      <div className="host-bubble">{message}</div>

      <style jsx>{`
        .host-wrap {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 100%;
          min-height: 300px;
          padding: 12px;
          overflow: hidden;
          border-radius: 22px;
          background: radial-gradient(circle at 50% 35%, #492078, #100d20 75%);
          color: white;
        }
        .host {
          position: relative;
          width: 220px;
          height: 235px;
          animation: float 3s ease-in-out infinite;
        }
        .aura {
          position: absolute;
          width: 220px;
          height: 220px;
          border-radius: 50%;
          background: #a855f733;
          filter: blur(25px);
        }
        .head {
          position: absolute;
          z-index: 3;
          top: 35px;
          left: 54px;
          width: 112px;
          height: 125px;
          border-radius: 48% 48% 45% 45%;
          background: linear-gradient(135deg, #ffd0a0, #c97950);
          border: 2px solid #8e4b38;
        }
        .hair {
          position: absolute;
          z-index: 4;
          top: 19px;
          left: 49px;
          width: 125px;
          height: 58px;
          border-radius: 65% 45% 20% 25%;
          background: #211b29;
          transform: rotate(-7deg);
          box-shadow: 12px -8px 0 -5px #34253a, -5px 4px 0 #17131f;
        }
        .eyebrows {
          position: absolute;
          top: 37px;
          left: 12px;
          display: flex;
          gap: 35px;
        }
        .eyebrows span {
          width: 28px;
          height: 7px;
          border-radius: 50%;
          background: #35201d;
          transform: rotate(-10deg);
        }
        .glasses {
          position: absolute;
          top: 47px;
          left: 7px;
          display: flex;
          gap: 5px;
        }
        .glasses span {
          width: 44px;
          height: 27px;
          border: 4px solid #17131f;
          border-radius: 8px 8px 14px 14px;
          background: #101326;
          box-shadow: inset 0 0 10px #6c72a0;
        }
        .nose {
          position: absolute;
          top: 70px;
          left: 52px;
          width: 10px;
          height: 17px;
          border-radius: 50%;
          background: #b76a4b;
        }
        .smile {
          position: absolute;
          top: 91px;
          left: 35px;
          width: 45px;
          height: 19px;
          overflow: hidden;
          border-radius: 5px 5px 25px 25px;
          background: #501d26;
        }
        .teeth {
          height: 7px;
          background: white;
          border-radius: 0 0 8px 8px;
        }
        .neck {
          position: absolute;
          z-index: 1;
          top: 148px;
          left: 92px;
          width: 38px;
          height: 32px;
          background: #c97950;
        }
        .body {
          position: absolute;
          z-index: 2;
          top: 166px;
          left: 22px;
          width: 176px;
          height: 90px;
          border-radius: 65px 65px 0 0;
          background: #171522;
          border: 2px solid #393044;
        }
        .shirt {
          position: absolute;
          top: 0;
          left: 62px;
          width: 48px;
          height: 70px;
          background: #f4f0ed;
          clip-path: polygon(0 0, 100% 0, 50% 100%);
        }
        .tie {
          position: absolute;
          top: 0;
          left: 83px;
          width: 15px;
          height: 70px;
          background: #a21caf;
          clip-path: polygon(50% 0, 100% 15%, 75% 100%, 25% 100%, 0 15%);
        }
        .lapel {
          position: absolute;
          top: 0;
          width: 45px;
          height: 60px;
          background: #292335;
        }
        .lapel.left {
          left: 35px;
          clip-path: polygon(0 0, 100% 25%, 65% 100%);
        }
        .lapel.right {
          right: 35px;
          clip-path: polygon(100% 0, 0 25%, 35% 100%);
        }
        .mic {
          position: absolute;
          z-index: 5;
          top: 130px;
          left: 8px;
          font-size: 42px;
          transform: rotate(-20deg);
          animation: mic 2s ease-in-out infinite;
        }
        .hand {
          position: absolute;
          z-index: 5;
          top: 145px;
          right: -4px;
          font-size: 38px;
          animation: wave 2s ease-in-out infinite;
        }
        .host-bubble {
          z-index: 6;
          max-width: 95%;
          padding: 12px 18px;
          border: 2px solid #a855f7;
          border-radius: 16px;
          background: #171126;
          text-align: center;
          font-weight: 800;
          box-shadow: 0 0 20px #a855f744;
        }
        .speaking .smile {
          animation: talk 0.22s infinite alternate;
        }
        .happy .smile { transform: scale(1.2); }
        .shock .smile { height: 28px; width: 22px; left: 47px; border-radius: 50%; }
        .tease .eyebrows span:first-child { transform: rotate(12deg); }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-9px); }
        }
        @keyframes wave {
          0%, 100% { transform: rotate(0); }
          50% { transform: rotate(18deg) translateY(-5px); }
        }
        @keyframes mic {
          0%, 100% { transform: rotate(-20deg); }
          50% { transform: rotate(-8deg); }
        }
        @keyframes talk {
          from { height: 8px; }
          to { height: 28px; }
        }
      `}</style>
    </div>
  );
}
