import Image from "next/image";
import loginBg from "../../../../public/assets/login-bg.webp";

/**
 * @component AuthHeroCard
 * @description Left-side promotional card shown on auth screens for desktop only.
 */
export function AuthHeroCard() {
  return (
    <div className="relative h-[90vh] w-full rounded-3xl bg-gradient-to-br from-white/20 to-transparent p-px">
      <div
        className="relative h-full w-full overflow-hidden rounded-[calc(1.5rem-1px)] bg-muted/80 shadow-lg"
        style={{ boxShadow: "0 4px 32px 0 rgba(0,0,0,0.10)" }}
      >
        <Image
          src={loginBg}
          alt=""
          fill
          priority
          className="object-cover"
          sizes="50vw"
        />
        <div className="flex h-full flex-col justify-between">
          <div className="p-6">
            <span className="logo-font text-lg text-white drop-shadow-md">
              TaskFlow
            </span>
          </div>

          <div className="mt-auto p-6">
            <h2 className="mb-2 text-2xl font-medium text-white/90 drop-shadow-md">
              Organização e Eficiência
            </h2>
            <p className="w-[90%] max-w-none text-base font-extralight leading-[1.3] text-white/80 drop-shadow-sm">
              Com o TaskFlow você pode gerenciar tarefas, acompanhar progresso e
              colaborar com sua equipe em um único lugar.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
