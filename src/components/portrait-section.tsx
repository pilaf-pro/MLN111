"use client"

export function PortraitSection() {
    return (
        <section className="py-16 bg-gradient-to-b from-background to-muted/30">
            <div className="container mx-auto px-4">
                <div className="flex justify-center">
                    <figure className="text-center">
                        <div className="relative inline-block">
                            <img
                                src="/images/Confucius_Tang_Dynasty.jpg"
                                alt="Chân dung Khổng Tử"
                                className="w-[350px] h-[640px] md:w-[350px] md:h-[640px] lg:w-[350px] lg:h-[640px] object-cover rounded-lg shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105"
                                style={{ aspectRatio: "350/640" }}
                            />
                        </div>
                        <figcaption className="text-sm md:text-base text-muted-foreground mt-4 font-medium">
                            Chân dung Khổng Tử (551-479 TCN)
                        </figcaption>
                    </figure>
                </div>
            </div>
        </section>
    )
}