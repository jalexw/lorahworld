"use client";

import "@schemavaults/theme/globals.css"
import "./gamepad-focus.css";

import type { PropsWithChildren } from "react";
import { LazyFramerMotionProvider, Toaster, TooltipProvider } from '@schemavaults/ui'
import AuthProvider from "./auth/auth-provider";
import type { AppId, SchemaVaultsAppEnvironment } from "@schemavaults/auth-react-provider";
import AllowInsecureDevUidAuthContext from "@/contexts/AllowInsecureDevUidAuthContext";
import ServiceWorkerRegistration from "@/components/service-worker/ServiceWorkerRegistration";
import GamepadPageNavigator from "@/components/gamepad/GamepadPageNavigator";

export interface ClientGlobalProvidersProps extends PropsWithChildren {
  environment: SchemaVaultsAppEnvironment;
  app_id: AppId;
  allow_insecure_dev_uid: boolean;
}

export default function ClientGlobalProviders(
  {
    children,
    environment,
    app_id,
    allow_insecure_dev_uid
  }: ClientGlobalProvidersProps
) {
  return (
    <AllowInsecureDevUidAuthContext.Provider value={allow_insecure_dev_uid}>
      <AuthProvider
        app_id={app_id}
        environment={environment}
        authed_on_unauthed_redirect_uri="/connect"
        authorize_uri="/auth/authorize"
        successful_authentication_redirect_uri="/connect"
        successful_logout_redirect_uri="/"
        unauthed_on_authed_redirect_uri="/"
        default_audiences={[]}
      >
        <LazyFramerMotionProvider>
          <TooltipProvider>
            {children}
            <Toaster />
            {/* Keeps the game on the device, for offline play */}
            <ServiceWorkerRegistration />
            {/* A gamepad works the pages outside the game (the game reads it itself) */}
            <GamepadPageNavigator />
          </TooltipProvider>
        </LazyFramerMotionProvider>
      </AuthProvider>
    </AllowInsecureDevUidAuthContext.Provider>
  )
}
