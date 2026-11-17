'use client';

import Image from 'next/image';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import { BackButton } from "@/components/ui/action-button";

const EASE = [0.43, 0.13, 0.23, 0.96] as const;

const containerVariants: Variants = {
    hidden: {
        opacity: 0,
        y: 30
    },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.7,
            ease: EASE,
            delayChildren: 0.1,
            staggerChildren: 0.1
        }
    }
};

const itemVariants: Variants = {
    hidden: {
        opacity: 0,
        y: 20
    },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.6,
            ease: EASE
        }
    }
};

const numberVariants: Variants = {
    hidden: (direction: number) => ({
        opacity: 0,
        x: direction * 40,
        y: 15,
        rotate: direction * 5
    }),
    visible: {
        opacity: 0.7,
        x: 0,
        y: 0,
        rotate: 0,
        transition: {
            duration: 0.8,
            ease: EASE
        }
    }
};

const ghostVariants: Variants = {
    hidden: {
        scale: 0.8,
        opacity: 0,
        y: 15,
        rotate: -5
    },
    visible: {
        scale: 1,
        opacity: 1,
        y: 0,
        rotate: 0,
        transition: {
            duration: 0.6,
            ease: EASE
        }
    },
    hover: {
        scale: 1.1,
        y: -10,
        rotate: [0, -5, 5, -5, 0],
        transition: {
            duration: 0.8,
            ease: "easeInOut",
            rotate: {
                duration: 2,
                ease: "linear",
                repeat: Infinity,
                repeatType: "reverse"
            }
        }
    },
    floating: {
        y: [-5, 5],
        transition: {
            y: {
                duration: 2,
                ease: "easeInOut",
                repeat: Infinity,
                repeatType: "reverse"
            }
        }
    }
};

export function NotFound() {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--canvas)] text-[var(--ink)] px-4">
            <AnimatePresence mode="wait">
                <motion.div
                    className="text-center"
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                >
                    <div className="flex items-center justify-center gap-4 md:gap-6 mb-8 md:mb-12">
                        <motion.span
                            className="text-[80px] md:text-[120px] font-bold text-[var(--ink)] opacity-70 font-signika select-none"
                            variants={numberVariants}
                            custom={-1}
                        >
                            4
                        </motion.span>
                        <motion.div
                            variants={ghostVariants}
                            whileHover="hover"
                            animate={["visible", "floating"]}
                        >
                            <Image
                                src="https://cdn.21st.dev/assets/mirror/88/8848c4fd858052c49c5a5d7267489c02b021c6cf3e31bfec02787e16f1ab7d0e.png"
                                alt="Ghost"
                                width={120}
                                height={120}
                                className="w-[80px] h-[80px] md:w-[120px] md:h-[120px] object-contain select-none"
                                draggable="false"
                                priority
                                unoptimized
                            />
                        </motion.div>
                        <motion.span
                            className="text-[80px] md:text-[120px] font-bold text-[var(--ink)] opacity-70 font-signika select-none"
                            variants={numberVariants}
                            custom={1}
                        >
                            4
                        </motion.span>
                    </div>

                    <motion.h1
                        className="text-3xl md:text-5xl font-bold text-[var(--ink)] mb-4 md:mb-6 opacity-90 font-dm-sans select-none"
                        variants={itemVariants}
                    >
                        Halaman Tidak Ada!
                    </motion.h1>

                    <motion.p
                        className="text-lg md:text-xl text-[var(--ink-muted)] mb-8 md:mb-12 opacity-80 font-dm-sans select-none"
                        variants={itemVariants}
                    >
                        Halaman yang kamu cari tidak ada di sini, silakan kembali ke halaman utama!
                    </motion.p>

                    <motion.div
                        variants={itemVariants}
                        whileHover={{
                            scale: 1.05,
                            transition: {
                                duration: 0.3,
                                ease: EASE
                            }
                        }}
                        className="flex justify-center"
                    >
                        <BackButton href="/" label="Kembali ke Halaman Utama" />
                    </motion.div>
                </motion.div>
            </AnimatePresence>
        </div>
    );
}

export default NotFound;
